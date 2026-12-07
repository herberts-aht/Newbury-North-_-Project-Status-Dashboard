/* AHT Project PDF Picker – office + folder boundary checks v3.
 * Uses the existing signed-in SharePointDataProvider. This is a client-side
 * access-control guard and navigation boundary, NOT a SharePoint ACL.
 * Each user's delegated Microsoft Graph rights MUST independently restrict
 * access to confidential libraries, offices, and projects.
 *
 * Room Builder and the dashboard's existing Graph configuration are untouched.
 */
(function () {
  'use strict';

  const ROOT_SITE = 'https://graph.microsoft.com/v1.0/';
  const LIMIT_ITEMS = 6000;
  const LIMIT_RESULTS = 200;
  const LIMIT_DEPTH = 24;
  const LIMIT_DISCOVERY_PAGES = 12;
  const MAX_FILE_BYTES = 100 * 1024 * 1024; // avoid a surprise browser memory spike
  const ui = {};
  let saveRequest=null,writing=false,revisionTool=null;
  const session = {
    editor: null, selection: null, project: null, location: null,
    site: null, drive: null, root: null, crumbs: [],
    generation: 0, busy: false
  };

  function provider() {
    if (typeof SharePointDataProvider === 'undefined' ||
        typeof SharePointDataProvider.graph !== 'function' ||
        typeof SharePointDataProvider.getAccessToken !== 'function') {
      throw new Error('The dashboard Microsoft/SharePoint connection is unavailable.');
    }
    return SharePointDataProvider;
  }
  function hasEditorAccess() {
    try {
      return Boolean(currentUser && currentUser.canEdit &&
        (currentUser.role === 'Admin' || currentUser.role === 'Project Admin' || currentUser.role === 'Editor'));
    } catch (_) { return false; }
  }
  function clean(value) { return String(value == null ? '' : value).trim(); }
  function addressKey(value) {
    return clean(value).toLowerCase().replace(/[.,#]/g,' ')
      .replace(/\b(drive|dr)\b/g,'dr').replace(/\b(road|rd)\b/g,'rd')
      .replace(/\b(street|st)\b/g,'st').replace(/\b(avenue|ave)\b/g,'ave')
      .replace(/\s+/g,' ').trim();
  }
  function officeKey(value) { return clean(value).toLowerCase().replace(/\s+office$/, '').trim(); }
  function authorizedProjectList() {
    if (!hasEditorAccess() || typeof allowedProjects !== 'function') return [];
    // An unscoped '*' role is not an explicit project assignment for Editors.
    // Admins can see dashboard-visible projects, subject to SharePoint ACLs.
    let candidates = allowedProjects() || [];
    const assigned = (typeof currentUser !== 'undefined' && currentUser && Array.isArray(currentUser.projects))
      ? currentUser.projects.map(clean) : [];
    if (assigned.includes('*') && currentUser.role !== 'Admin') {
      return [];
    }
    if (!assigned.includes('*')) {
      candidates = candidates.filter(project => assigned.includes(clean(project.id)));
    }
    return candidates.filter(project => project && !project.archived);
  }
  function locationFor(project) {
    // Only use persisted links within the *verified* office library.
    const officeMatches = (window.AHT_OFFICE_DOCUMENT_LIBRARIES || []).filter(item =>
      item && clean(item.office) && clean(item.siteUrl) && clean(item.library) &&
      officeKey(item.office) === officeKey(project.division || project.office));
    if (officeMatches.length === 1 && clean(project.ahtDocFolderId) && clean(project.ahtDocDriveId) &&
        clean(project.ahtDocSiteUrl) === clean(officeMatches[0].siteUrl)) {
      return {
        ...officeMatches[0],
        folderId: clean(project.ahtDocFolderId),
        driveId: clean(project.ahtDocDriveId),
        folderName: clean(project.ahtDocFolderName)
      };
    }
    const entries = window.AHT_PROJECT_DOCUMENT_LOCATIONS || [];
    const matches = entries.filter(item => {
      if (!item || !clean(item.office) || !clean(item.folder) || !clean(item.library) || !clean(item.siteUrl)) return false;
      // Never cross an office boundary even if different offices use the same address.
      if (officeKey(project.division || project.office) !== officeKey(item.office)) return false;
      if (item.projectId) return clean(item.projectId) === clean(project.id);
      if (item.projectKey) return clean(item.projectKey) === clean(project.projectKey || project.key);
      return Boolean(item.projectAddress && addressKey(item.projectAddress) === addressKey(project.address));
    });
    // Duplicate explicit mappings are unsafe; do not fall back to discovery.
    if (matches.length > 1) return null;
    if (matches.length === 1) return matches[0];

    const offices = (window.AHT_OFFICE_DOCUMENT_LIBRARIES || []).filter(item =>
      item && clean(item.siteUrl) && clean(item.library) && clean(item.office) &&
      officeKey(item.office) === officeKey(project.division || project.office));
    // Require both a verified office and a usable street address.
    if (offices.length !== 1 || !clean(project.address) || clean(project.address).length < 6) return null;
    return offices[0];
  }
  function availableProjects() {
    return authorizedProjectList().map(project => ({ project, location:locationFor(project) }))
      .filter(row => row.location)
      .sort((a,b) => (officeKey(a.location.office).localeCompare(officeKey(b.location.office)) ||
        clean(a.project.name || a.project.address).localeCompare(clean(b.project.name || b.project.address))));
  }
  function ensureCurrentAuthorization() {
    if (!hasEditorAccess() || !session.project || !session.location) throw new Error('Your tool access is unavailable.');
    const live = availableProjects().find(row => clean(row.project.id) === clean(session.project.id) &&
      clean(row.location.siteUrl) === clean(session.location.siteUrl) &&
      clean(row.location.library) === clean(session.location.library) &&
      clean(row.location.folder || row.location.folderId || '') === clean(session.location.folder || session.location.folderId || '') &&
      officeKey(row.project.division || row.project.office) === officeKey(session.location.office));
    if (!live) throw new Error('Your project access or document mapping has changed. Reopen the picker.');
    const frame = document.querySelector('#aht-tools-hub [data-aht-hub-frame]');
    if (!frame || frame.contentWindow !== session.editor || !session.editor ||
        frame.getAttribute('src') === 'about:blank') {
      throw new Error('The active markup editor has changed. Reopen its document picker.');
    }
    return live;
  }
  function text(element, value) { element.textContent = String(value == null ? '' : value); }
  function el(tag, className, txt) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (txt !== undefined) node.textContent = txt;
    return node;
  }
  function showStatus(message, error) {
    text(ui.status, message);
    ui.status.classList.toggle('error', Boolean(error));
  }
  function busy(value) {
    session.busy = value;
    ui.project.disabled = value;
    ui.search.disabled = value;
    ui.searchButton.disabled = value;
    ui.refresh.disabled = value;
    if(ui.saveFolder)ui.saveFolder.disabled=value||!saveRequest||!session.root||!session.crumbs.length;
    if(ui.close)ui.close.disabled=writing;
  }
  function buildUI() {
    if (ui.layer) return;
    ui.layer = el('div');
    ui.layer.id = 'aht-project-docs';
    ui.layer.hidden = true;
    ui.layer.setAttribute('role','presentation');
    const dialog = el('div','aht-doc-dialog');
    dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-modal','true');
    dialog.setAttribute('aria-labelledby','ahtDocHeading');
    const head = el('div','aht-doc-head');
    const headline = el('div');
    const heading = el('h2',null,'Open a SharePoint Drawing');
    heading.id = 'ahtDocHeading'; ui.heading=heading;
    ui.subtitle=el('p','aht-doc-sub','Choose an assigned project, then browse its PDFs.');headline.append(heading,ui.subtitle);
    ui.close = el('button','aht-doc-close','✕ Close');
    ui.close.type = 'button';
    ui.close.addEventListener('click', () => close());
    head.append(headline,ui.close);
    const body = el('div','aht-doc-body');
    const label = el('label','aht-doc-label','Authorized project');
    label.htmlFor = 'aht-doc-project';
    ui.project = el('select','aht-doc-select');
    ui.project.id = 'aht-doc-project';
    ui.project.addEventListener('change', () => selectProject(ui.project.value));
    ui.context = el('div','aht-doc-context');
    ui.crumbs = el('div','aht-doc-crumbs');
    ui.crumbs.setAttribute('aria-label','Current SharePoint folder');
    ui.list = el('div','aht-doc-results');
    ui.list.setAttribute('aria-label','Folders and PDFs');
    const searchLabel = el('label','aht-doc-label','Find a PDF anywhere in this project');
    searchLabel.htmlFor = 'aht-doc-search';
    searchLabel.style.marginTop = '14px';
    ui.search = el('input','aht-doc-search');
    ui.search.id = 'aht-doc-search';
    ui.search.type = 'search';
    ui.search.placeholder = 'Part of a PDF filename';
    ui.search.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); searchProject(); }
    });
    const actions = el('div','aht-doc-tools');
    ui.searchButton = el('button',null,'Search whole project');
    ui.searchButton.type='button';
    ui.searchButton.addEventListener('click',searchProject);
    ui.refresh = el('button',null,'Show current folder');
    ui.refresh.type='button';
    ui.refresh.addEventListener('click', () => loadCurrentFolder());
    actions.append(ui.searchButton,ui.refresh);ui.searchLabel=searchLabel;ui.actions=actions;
    ui.status = el('div','aht-doc-status');
    ui.status.setAttribute('role','status');
    ui.status.setAttribute('aria-live','polite');
    body.append(label,ui.project,ui.context,ui.crumbs,ui.list,searchLabel,ui.search,actions,ui.status);
    const foot = el('div','aht-doc-foot');
    ui.footNote=el('span',null,'Read-only original • Markups export from the editor');
    ui.saveControls=el('div');ui.saveControls.style.cssText='display:none;flex-direction:column;gap:8px;margin-top:12px';
    ui.saveSummary=el('div','aht-doc-context');ui.remember=el('input');ui.remember.type='checkbox';ui.remember.checked=true;
    const rememberLabel=el('label','aht-doc-label');rememberLabel.append(ui.remember,document.createTextNode(' Remember this destination for this project and tool'));
    ui.saveFolder=el('button',null,'Save revision in this folder');ui.saveFolder.type='button';ui.saveFolder.style.cssText='background:#1c6399;color:white;border:1px solid #1c6399;border-radius:7px;padding:10px 14px;font-weight:700';ui.saveFolder.onclick=saveRevision;
    ui.saveControls.append(ui.saveSummary,rememberLabel,ui.saveFolder);body.append(ui.saveControls);
    foot.append(ui.footNote,el('span',null,'Your Microsoft SharePoint permissions still apply'));
    dialog.append(head,body,foot);
    ui.layer.appendChild(dialog);
    ui.layer.addEventListener('mousedown', event => { if (event.target === ui.layer) close(); });
    document.body.appendChild(ui.layer);
  }
  function close(result=null) {
    if(writing)return;
    const request=saveRequest;saveRequest=null;revisionTool=null;
    session.generation++;
    session.editor = null;
    session.project = null;
    session.location = null;
    session.crumbs = [];
    session.root = null;
    ui.layer.hidden = true;
    document.removeEventListener('keydown', onKeyDown);
    busy(false);
    if(request)request.resolve(result);
  }
  function onKeyDown(event) { if (event.key === 'Escape') { event.preventDefault(); close(); } }
  function renderCrumbs() {
    ui.crumbs.replaceChildren();
    session.crumbs.forEach((item,index) => {
      if (index) ui.crumbs.appendChild(el('span',null,'›'));
      const button = el('button',null,item.name);
      button.type = 'button';
      button.setAttribute('aria-current', index === session.crumbs.length - 1 ? 'page' : 'false');
      button.disabled = session.busy;
      button.addEventListener('click',() => navigate(index));
      ui.crumbs.appendChild(button);
    });
  }
  function messageRow(message) {
    ui.list.replaceChildren(el('div','aht-doc-loading',message));
  }
  async function graph(path) {
    ensureCurrentAuthorization();await verifyStudio(session.editor);ensureCurrentAuthorization();
    return provider().graph(path);
  }
  // The Graph /children endpoint normally returns items in the requested folder.
  // Re-check each DriveItem's actual parent to reject shortcuts/remote shared
  // items that might jump into an unrelated project or document library.
  // This is defense in depth, NOT a replacement for SharePoint ACLs.
  function verifiedDirectChild(item, parentId, driveId) {
    if (!item || !item.id || item.remoteItem || !(item.folder || item.file)) return false;
    const parent = item.parentReference;
    return Boolean(parent && clean(parent.id) === clean(parentId) &&
      clean(parent.driveId) === clean(driveId));
  }
  async function children(folderId) {
    ensureCurrentAuthorization();
    if (!session.drive?.id || !session.root?.id || !folderId) {
      throw new Error('The authorized project folder is unavailable. Select the project again.');
    }
    // Never follow arbitrary nextLinks or unknown Graph hosts.
    const driveId = session.drive.id;
    const rows=[];
    let next = `/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(folderId)}/children?$select=id,name,size,lastModifiedDateTime,folder,file,parentReference,remoteItem&$top=200`;
    let pages=0, skipped=0, examined=0;
    while (next) {
      if (++pages > 150) throw new Error('This folder contains too many pages to browse safely.');
      const result=await graph(next);
      for (const item of result.value || []) {
        examined++;
        if (verifiedDirectChild(item, folderId, driveId)) {
          rows.push(item);
        } else {
          skipped++;
        }
      }
      next=result['@odata.nextLink']||'';
      if (next && !next.startsWith(ROOT_SITE)) throw new Error('Unexpected Graph pagination URL.');
    }
    if (skipped) console.warn('AHT Project PDFs: ignored items without a verified direct parent in the selected office drive:', skipped);
    if (examined && !rows.length) {
      throw new Error('SharePoint did not return verifiable folder locations. No files were opened. Ask your project administrator to check this document library.');
    }
    return rows;
  }
  function renderItems(items, isSearch, counts) {
    ui.list.replaceChildren();
    const visible = items.filter(item => (!isSearch&&item.folder) || (revisionTool?item.file&&item.name==='AHT_Revision.json':!saveRequest&&item.file&&/\.pdf$/i.test(clean(item.name))));
    visible.sort((a,b) => Number(Boolean(b.folder))-Number(Boolean(a.folder)) || clean(a.name).localeCompare(clean(b.name)));
    if (!visible.length) { messageRow(saveRequest?'No subfolders. You can save in this folder.':isSearch ? 'No matching PDFs found.' : 'No PDF files or subfolders here.'); return; }
    for (const item of visible) {
      const entry = el('button','aht-doc-item'); entry.type = 'button';
      const folder = Boolean(item.folder);
      entry.appendChild(el('span','aht-doc-item-icon',folder?'📁':'📄'));
      const desc = el('div'); desc.style.minWidth='0';
      desc.append(el('span','aht-doc-item-name',revisionTool&&!folder?(item.revisionName||session.crumbs.at(-1)?.name||item.name):item.name));
      const metadata = isSearch && item.displayPath ? item.displayPath :
        folder ? 'Open folder' :
        [item.lastModifiedDateTime ? new Date(item.lastModifiedDateTime).toLocaleDateString() : '',
         typeof item.size === 'number' ? `${(item.size/1048576).toFixed(1)} MB` : ''].filter(Boolean).join(' · ');
      if (metadata) desc.append(el('span','aht-doc-item-meta',metadata));
      entry.append(desc,el('span','aht-doc-item-arrow',folder?'›':'Open →'));
      entry.addEventListener('click',() => {
        if (session.busy) return;
        if (folder) { if (!isSearch) enterFolder(item); }
        else if(revisionTool)openRevision(item);else openPDF(item);
      });
      ui.list.appendChild(entry);
    }
    if (counts && counts.truncated) showStatus(`Showing first ${LIMIT_RESULTS} results. Narrow your search.`,false);
  }
  async function loadCurrentFolder() {
    const token=++session.generation;
    try {
      ensureCurrentAuthorization();
      busy(true);
      renderCrumbs();
      messageRow('Loading PDFs and subfolders…');
      showStatus('Reading this project folder…');
      const current=session.crumbs[session.crumbs.length-1];
      if (!current) throw new Error('Choose a project first.');
      const items=await children(current.id);
      if (token!==session.generation) return;
      renderItems(items,false);
      showStatus(saveRequest?`${items.filter(x=>x.folder).length} subfolders · Choose this folder or navigate deeper.`:`${items.filter(x=>x.folder).length} subfolders · ${items.filter(x=>x.file&&/\.pdf$/i.test(clean(x.name))).length} PDFs in this folder.`);
      if(saveRequest)text(ui.saveSummary,'Destination: '+session.crumbs.map(x=>x.name).join(' / ')+' / '+saveRequest.stem);
    } catch(error) {
      if (token===session.generation) { messageRow('This folder could not be opened.'); showStatus(error.message||error,true); }
    } finally { if (token===session.generation) { busy(false); renderCrumbs(); } }
  }
  function enterFolder(item) {
    if (!item.folder || !item.id || session.crumbs.length >= LIMIT_DEPTH) return;
    session.crumbs.push({id:item.id,name:item.name});
    loadCurrentFolder();
  }
  function navigate(index) {
    if (session.busy || index < 0 || index >= session.crumbs.length) return;
    session.crumbs = session.crumbs.slice(0,index+1);
    loadCurrentFolder();
  }
  function safeFolderParts(folder) {
    const parts = clean(folder).split('/').map(clean);
    if (!parts.length || parts.some(p=>!p || p === '.' || p === '..' || p.includes('\\') || p.includes('?') || p.includes('#'))) {
      throw new Error('The saved project folder mapping is invalid.');
    }
    return parts;
  }
  function normalizedStreetAddress(value) {
    return clean(value).toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\b(drive|dr)\b/g, 'dr')
      .replace(/\b(road|rd)\b/g, 'rd')
      .replace(/\b(street|st)\b/g, 'st')
      .replace(/\b(avenue|ave)\b/g, 'ave')
      .replace(/\b(boulevard|blvd)\b/g, 'blvd')
      .replace(/\b(lane|ln)\b/g, 'ln')
      .replace(/\b(court|ct)\b/g, 'ct')
      .replace(/\s+/g,' ').trim();
  }
  function matchesTopLevelProjectFolder(item, project, rootId, driveId) {
    if (!item || !item.folder || !item.id || item.remoteItem || !item.parentReference) return false;
    if (clean(item.parentReference.id) !== clean(rootId)) return false;
    if (item.parentReference.driveId && clean(item.parentReference.driveId) !== clean(driveId)) return false;
    const address = normalizedStreetAddress(project.address);
    const name = normalizedStreetAddress(item.name);
    return address.length >= 6 && (name === address || name.endsWith(' ' + address));
  }
  async function discoverProjectFolder(project, drive) {
    // Graph searches ONLY the selected office's Projects drive, never all sites.
    // Its search results can include file CONTENT hits and remote shared items:
    // explicitly require a unique, immediate child folder of that drive root.
    const root = await graph(`/drives/${encodeURIComponent(drive.id)}/root?$select=id,name,folder`);
    if (!root?.id || !root.folder) throw new Error('The office document-library root could not be verified.');
    const q = clean(project.address).replace(/'/g,"''");
    if (q.length < 6) throw new Error('The project address is missing; add an explicit document-folder mapping.');
    let next = `/drives/${encodeURIComponent(drive.id)}/root/search(q='${encodeURIComponent(q)}')?$select=id,name,folder,parentReference,remoteItem&$top=200`;
    let pages = 0;
    const matching = new Map();
    while (next) {
      if (++pages > LIMIT_DISCOVERY_PAGES) throw new Error('Too many SharePoint search results. Use an explicit folder mapping for this project.');
      const result = await graph(next);
      for (const item of result?.value || []) {
        if (matchesTopLevelProjectFolder(item,project,root.id,drive.id)) matching.set(item.id,item);
      }
      next = result?.['@odata.nextLink'] || '';
      if (next && !next.startsWith(ROOT_SITE)) throw new Error('Unexpected SharePoint search pagination URL.');
    }
    if (matching.size === 0) throw new Error(`No top-level folder ending with "${project.address}" was found in ${project.division}'s ${drive.name} library. Ask a Project Admin to verify the project address or set an exact folder mapping.`);
    if (matching.size !== 1) throw new Error(`Multiple project folders match "${project.address}" in the ${drive.name} library. Ask a Project Admin to set an exact folder mapping; no folder was opened.`);
    return [...matching.values()][0];
  }
  async function selectProject(projectId) {
    const token=++session.generation;
    session.project=null; session.location=null; session.drive=null; session.root=null; session.crumbs=[];
    renderCrumbs();
    messageRow('Opening the project document folder…');
    const entry=availableProjects().find(row=>clean(row.project.id)===clean(projectId));
    if (!entry) { showStatus('Select an authorized and configured project.',true); return; }
    session.project=entry.project;
    session.location=entry.location;
    const where=entry.location;
    text(ui.context,`${where.office} office · ${where.library} library · ${where.folder || 'Automatic folder lookup by address'}`);
    try {
      busy(true);
      showStatus('Connecting to your project documents…');
      const siteURL=new URL(where.siteUrl);
      if (siteURL.protocol!=='https:' || siteURL.hostname.toLowerCase()!=='ahtglobalteam.sharepoint.com') {
        throw new Error('The project mapping must point to the approved AHT SharePoint tenant.');
      }
      const sitePath=siteURL.pathname.replace(/^\/+|\/+$/g,'');
      if (!sitePath.startsWith('sites/')) throw new Error('The project SharePoint site path is invalid.');
      const site=await graph(`/sites/${encodeURIComponent(siteURL.hostname)}:/${sitePath}?$select=id,displayName,webUrl`);
      if (token!==session.generation) return;
      const drives=await graph(`/sites/${encodeURIComponent(site.id)}/drives?$select=id,name,webUrl`);
      if (token!==session.generation) return;
      const matches=(drives.value||[]).filter(x=>officeKey(x.name)===officeKey(where.library));
      if (matches.length!==1) throw new Error(`The mapped '${where.library}' document library is unavailable in this Microsoft session.`);
      session.site=site;
      session.drive=matches[0];
      let root;
      if (where.folderId) {
        if (clean(session.drive.id) !== clean(where.driveId)) {
          throw new Error('The saved project folder belongs to a different document library. Have an administrator verify the link in Room Builder.');
        }
        root=await graph(`/drives/${encodeURIComponent(session.drive.id)}/items/${encodeURIComponent(where.folderId)}?$select=id,name,folder,parentReference,remoteItem`);
        const driveRoot=await graph(`/drives/${encodeURIComponent(session.drive.id)}/root?$select=id,name,folder`);
        if (!root?.folder || root?.remoteItem ||
            clean(root?.parentReference?.id) !== clean(driveRoot?.id)) {
          throw new Error('The saved folder is not a verified top-level project folder in this office library.');
        }
      } else if (where.folder) {
        const path=safeFolderParts(where.folder).map(encodeURIComponent).join('/');
        // Verified per-project override: no office-wide discovery needed.
        root=await graph(`/drives/${encodeURIComponent(session.drive.id)}/root:/${path}?$select=id,name,folder,webUrl`);
      } else {
        showStatus(`Finding the assigned project's folder within ${where.office}…`);
        root=await discoverProjectFolder(entry.project,session.drive);
      }
      if (token!==session.generation) return;
      if (!root.id || !root.folder) throw new Error('The mapped project folder was not found.');
      session.root=root;
      text(ui.context,`${where.office} office · ${where.library} library · ${root.name}${where.folder || where.folderId ? ' (verified)' : ' (auto-matched)'}`);
      session.crumbs=[{id:root.id,name:root.name}];
      if(saveRequest)await restoreDestination(token);else if(revisionTool)await restoreRevisionDestination(token);
      await loadCurrentFolder();
    } catch(error) {
      if (token===session.generation) { messageRow('Unable to open this project.'); showStatus(error.message||error,true); }
    } finally { if (token===session.generation) busy(false); }
  }
  async function searchProject() {
    if(revisionTool)return searchRevisions();
    const q=clean(ui.search.value).toLocaleLowerCase();
    if (q.length<2) { showStatus('Enter at least two filename characters before searching.',true); return; }
    const token=++session.generation;
    try {
      ensureCurrentAuthorization();
      if (!session.root) throw new Error('Choose a project first.');
      busy(true);
      messageRow('Searching within the selected project…');
      const queue=[{id:session.root.id, path:session.root.name, depth:0}];
      const visited=new Set();
      const matches=[];
      let inspected=0;
      let truncated=false;
      while (queue.length) {
        if (token!==session.generation) return;
        const folder=queue.shift();
        if (visited.has(folder.id)) continue;
        visited.add(folder.id);
        if (folder.depth>LIMIT_DEPTH || inspected>=LIMIT_ITEMS) {truncated=true;break;}
        showStatus(`Searching project… ${visited.size} folders inspected`);
        const items=await children(folder.id);
        for (const item of items) {
          inspected++;
          if (inspected>LIMIT_ITEMS) {truncated=true;break;}
          if (item.folder && item.id && folder.depth<LIMIT_DEPTH) queue.push({id:item.id,path:`${folder.path} / ${item.name}`,depth:folder.depth+1});
          else if (item.file && /\.pdf$/i.test(clean(item.name)) && clean(item.name).toLocaleLowerCase().includes(q)) {
            matches.push({...item,displayPath:folder.path});
          }
          if (matches.length>=LIMIT_RESULTS) {truncated=true;break;}
        }
        if(truncated)break;
      }
      if (token!==session.generation) return;
      renderItems(matches,true,{truncated});
      showStatus(`${matches.length} matching PDFs found${truncated ? ' (search limit reached; narrow your search)' : ''}.`);
    } catch(error) {
      if(token===session.generation) { messageRow('Search could not be completed.'); showStatus(error.message||error,true); }
    } finally { if(token===session.generation) {busy(false);renderCrumbs();} }
  }
  async function openPDF(item) {
    const token=++session.generation;
    try {
      ensureCurrentAuthorization();
      if (!item.file || !item.id || !/\.pdf$/i.test(clean(item.name))) throw new Error('Select a PDF file.');
      if (!item.parentReference || clean(item.parentReference.driveId) !== clean(session.drive?.id) || item.remoteItem) {
        throw new Error('This PDF does not belong to the selected project library.');
      }
      if (typeof item.size==='number' && item.size>MAX_FILE_BYTES) throw new Error('This PDF is over the 100 MB browser limit. Download it from SharePoint and use the local PDF option.');
      // AHT_LABEL_SHAREPOINT_PICKER_V1: Only the authenticated dashboard's
      // active Wire Label Printer may use #file. All five markup tools continue
      // using their existing #fileInput handler and replacement confirmation.
      const activeFrame=document.querySelector('#aht-tools-hub [data-aht-hub-frame]');
      const labelEditor=Boolean(activeFrame && activeFrame.contentWindow===session.editor &&
        /^tools\/AHT_Wire_Label_Print_Tool\.html(?:[?#]|$)/.test(activeFrame.getAttribute('src')||''));
      const input=labelEditor
        ? session.editor.document.getElementById('file')
        : (session.editor.document.getElementById('fileInput') || session.editor.document.getElementById('pdfFile'));
      if (!input) throw new Error('The editor PDF input is not available.');
      const editorName=labelEditor ? null : (session.editor.document.getElementById('fileName') || session.editor.document.getElementById('fileLabel'));
      if (editorName && !/no file chosen|no plan loaded/i.test(editorName.textContent || '') &&
          !window.confirm('Loading another PDF may invalidate existing markups. Export your marked-up PDF and Save Work (JSON) first. Replace the current drawing?')) return;
      busy(true);
      showStatus(`Loading ${item.name} from SharePoint…`);
      await verifyStudio(session.editor);
      const tokenString=await provider().getAccessToken();
      if(token!==session.generation) return;
      ensureCurrentAuthorization();
      const url=`${ROOT_SITE}drives/${encodeURIComponent(session.drive.id)}/items/${encodeURIComponent(item.id)}/content`;
      const response=await fetch(url,{headers:{Authorization:`Bearer ${tokenString}`}});
      if(token!==session.generation) return;
      if(!response.ok) {
        let detail='';
        try { const body=await response.json();detail=body?.error?.message||body?.error?.code||''; } catch(_) {}
        throw new Error(`SharePoint PDF download failed (${response.status})${detail ? ': '+detail : ''}.`);
      }
      const buffer=await response.arrayBuffer();
      if(buffer.byteLength>MAX_FILE_BYTES) throw new Error('PDF exceeds the 100 MB browser limit.');
      if(token!==session.generation) return;
      ensureCurrentAuthorization();
      if(buffer.byteLength < 5 || String.fromCharCode(...new Uint8Array(buffer.slice(0,5))) !== '%PDF-') {
        throw new Error('SharePoint returned a file that does not appear to be a PDF.');
      }
      const file=new File([buffer],item.name,{type:'application/pdf'});
      if(studioFrame(session.editor)){const editor=session.editor;await verifyStudio(editor);ensureCurrentAuthorization();if(token!==session.generation)return;if(typeof editor.AHTOpenSourceDrawing!=='function')throw Error('Studio drawing loader unavailable. Refresh dashboard.');const loaded=await editor.AHTOpenSourceDrawing(file);if(token===session.generation&&loaded===true)close();return;}
      const transfer=new DataTransfer();
      transfer.items.add(file);
      input.files=transfer.files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      // The tool's existing asynchronous onchange handler loads and renders it.
      close();
    } catch(error) {
      if(token===session.generation) showStatus(error.message||error,true);
    } finally { if(token===session.generation) busy(false); }
  }
  function studioFrame(win){try{return new URL(win.location.href).pathname.endsWith('/tools/AHT_integrated_design_studio_pilot.html');}catch(_){return false;}}
  async function verifyStudio(win){if(!studioFrame(win))return;const bridge=window.AHTStudioPilotBridge;if(!bridge||await bridge.available(win)!==true)throw Error('Studio owner authorization unavailable.');}
  async function openForEditor(win,request=null,revision=null) {
    if(!hasEditorAccess()) { window.alert('SharePoint documents are available to authorized Editors and Administrators only.'); return false; }
    const frame=document.querySelector('#aht-tools-hub [data-aht-hub-frame]');
    if(!frame || frame.contentWindow!==win || frame.getAttribute('src')==='about:blank') {
      window.alert('Open this PDF tool through the dashboard first.'); return false;
    }
    if(writing||saveRequest)return false;
    try{await verifyStudio(win);}catch(e){window.alert(e.message);return false;}
    buildUI();saveRequest=request;revisionTool=revision;
    text(ui.heading,request?'Save Drawing Revision to SharePoint':revision?'Open Saved Drawing Revision':'Open a SharePoint Drawing');
    text(ui.subtitle,request?'Choose a verified project folder for this new revision package.':revision?'Choose a project, then browse or search for saved '+revision+' revisions.':'Choose an assigned project, then browse its PDFs.');
    text(ui.footNote,request?'New revision folder • Existing files are never replaced':'Read-only original • Markups export from the editor');
    ui.searchLabel.hidden=ui.search.hidden=ui.actions.hidden=!!request;ui.saveControls.style.display=request?'flex':'none';ui.remember.checked=true;
    session.editor=win;
    session.project=null;
    session.location=null;
    session.root=null;
    session.drive=null;
    session.crumbs=[];
    session.generation++;
    const mapped=availableProjects();
    ui.project.replaceChildren(el('option',null,'Select project…'));
    ui.project.firstChild.value='';
    mapped.forEach(row=>{
      const option=el('option',null,`${row.location.office} — ${row.project.name || row.project.address}`);
      option.value=clean(row.project.id);
      ui.project.append(option);
    });
    ui.search.value='';ui.search.placeholder=revision?'Revision name or part of filename':'Part of a PDF filename';text(ui.searchLabel,revision?'Find saved revisions within this project':'Find a PDF anywhere in this project');
    text(ui.context,'');
    renderCrumbs();
    messageRow(mapped.length ? (request?'Choose a project and destination folder.':'Choose a project to browse its PDF drawings.') : 'No configured office document library is available for your assigned projects.');
    showStatus(mapped.length ? (request?'Select the destination for your new revision.':'SharePoint originals remain read-only.') : 'Ask a Project Admin to verify your assignments and configure your office SharePoint library.',!mapped.length);
    ui.layer.hidden=false;
    document.addEventListener('keydown',onKeyDown);
    const active = (typeof currentProject === 'function') ? currentProject() : null;
    const match = active && mapped.find(row=>clean(row.project.id)===clean(active.id));
    if(match) { ui.project.value=clean(match.project.id); await selectProject(ui.project.value); }
    else ui.project.focus();
    return true;
  }
  function destinationKey(){return 'aht:revision-destination:v1:'+clean(currentUser.id||currentUser.email||currentUser.name)+':'+clean(session.project.id)+':'+saveRequest.tool;}
  async function restoreDestination(token){
    try{const saved=JSON.parse(localStorage.getItem(destinationKey())||'null');if(!saved||saved.drive!==session.drive.id||saved.root!==session.root.id||!Array.isArray(saved.path))return;
      for(const id of saved.path.slice(0,LIMIT_DEPTH-1)){if(token!==session.generation)return;const rows=await children(session.crumbs.at(-1).id);const folder=rows.find(x=>x.folder&&x.id===id);if(!folder)break;session.crumbs.push({id:folder.id,name:folder.name});}
    }catch(e){console.warn('Remembered destination unavailable',e);}
  }
  async function graphWrite(path,body){
    ensureCurrentAuthorization();await verifyStudio(session.editor);const access=await provider().getAccessToken();ensureCurrentAuthorization();
    const res=await fetch(ROOT_SITE+path.replace(/^\//,''),{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await res.json().catch(()=>({}));if(!res.ok)throw Error('SharePoint '+res.status+': '+(result.error?.message||res.statusText));return result;
  }
  function validName(n){return typeof n==='string'&&n.length>0&&n.length<=200&&!/[~"#%&*:<>?\/\\{|}\x00-\x1f]/.test(n)&&!/[. ]$/.test(n)&&n!=='.'&&n!=='..';}
  async function uploadFile(folder,file){
    ensureCurrentAuthorization();
    const path='/drives/'+encodeURIComponent(session.drive.id)+'/items/'+encodeURIComponent(folder.id)+':/'+encodeURIComponent(file.name)+':/createUploadSession';
    const up=await graphWrite(path,{item:{'@microsoft.graph.conflictBehavior':'fail',name:file.name}});
    const url=new URL(up.uploadUrl);if(url.protocol!=='https:')throw Error('Invalid upload session URL.');
    const chunk=10*1024*1024;
    let result;
    for(let offset=0;offset<file.blob.size;offset+=chunk){
      ensureCurrentAuthorization();await verifyStudio(session.editor);ensureCurrentAuthorization();const end=Math.min(offset+chunk,file.blob.size);
      const res=await fetch(url.href,{method:'PUT',headers:{'Content-Range':'bytes '+offset+'-'+(end-1)+'/'+file.blob.size},body:file.blob.slice(offset,end)});
      result=await res.json().catch(()=>({}));if(!res.ok)throw Error('Upload failed for '+file.name+' ('+res.status+'): '+(result.error?.message||res.statusText));
      if(end<file.blob.size&&res.status!==202)throw Error('Unexpected upload response for '+file.name);
      if(end===file.blob.size&&(![200,201].includes(res.status)||!result.id))throw Error('Upload completion not confirmed for '+file.name);
    }
    if(!result?.id||result.name!==file.name||Number(result.size)!==file.blob.size)throw Error('SharePoint could not verify '+file.name);
    return result;
  }
  async function saveRevision(){
    if(!saveRequest||session.busy||writing)return;
    const req=saveRequest,completed=[];let folder=null;
    try{
      ensureCurrentAuthorization();const parent=session.crumbs.at(-1);
      if(!parent||!session.root)throw Error('Select a destination first.');
      if(!validName(req.stem)||req.files.some(f=>!validName(f.name)||!f.blob||!f.blob.size||f.blob.size>MAX_FILE_BYTES))throw Error('Check filenames (unsupported characters or length) and file sizes (100 MB maximum per file).');
      if(!window.confirm('Create a new revision folder in SharePoint?\n\n'+session.crumbs.map(x=>x.name).join(' / ')+' / '+req.stem+'\n\n'+req.files.map(f=>f.name).join('\n')+'\n\nConfirm this folder is appropriate for internal editable work. Existing revisions will not be overwritten.'))return;
      writing=true;busy(true);renderCrumbs();
      // Revalidate the full selected path from the authorized project root before writing.
      let ancestor=session.root.id;for(const crumb of session.crumbs.slice(1)){const rows=await children(ancestor);if(!rows.some(x=>x.folder&&x.id===crumb.id))throw Error('Destination folder has moved. Reopen the picker.');ancestor=crumb.id;}
      const existing=await children(parent.id);if(existing.some(x=>clean(x.name).toLowerCase()===req.stem.toLowerCase()))throw Error('This revision already exists. Cancel and choose a new revision number.');
      showStatus('Creating new revision folder…');
      folder=await graphWrite('/drives/'+encodeURIComponent(session.drive.id)+'/items/'+encodeURIComponent(parent.id)+'/children',{name:req.stem,folder:{},'@microsoft.graph.conflictBehavior':'fail'});
      if(!folder.folder||folder.name!==req.stem||!verifiedDirectChild(folder,parent.id,session.drive.id))throw Error('New folder could not be verified; no file uploads attempted.');
      for(const file of req.files){showStatus('Uploading '+file.name+' ('+(completed.length+1)+' of '+req.files.length+')…');const item=await uploadFile(folder,file);completed.push({name:item.name,id:item.id,size:item.size,kind:file.kind});}
      const manifest={schema:'aht-drawing-revision-v1',projectId:clean(session.project.id),projectName:clean(session.project.name||session.project.address),tool:req.tool,revision:req.stem,sourceName:req.sourceName,createdAt:new Date().toISOString(),files:completed};
      await uploadFile(folder,{name:'AHT_Revision.json',blob:new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'})});
      if(ui.remember.checked){try{localStorage.setItem(destinationKey(),JSON.stringify({drive:session.drive.id,root:session.root.id,path:session.crumbs.slice(1).map(x=>x.id)}));}catch(_){}}
      const result={ok:true,folderName:folder.name,webUrl:folder.webUrl||'',files:completed};writing=false;close(result);
    }catch(e){const detail=(folder?' New folder may contain partial files; completed: '+(completed.map(x=>x.name).join(', ')||'none')+'. No existing revision was replaced.':'');showStatus((e.message||String(e))+detail,true);if(folder){req.resolve({ok:false,partial:true,message:(e.message||String(e))+detail});saveRequest=null;writing=false;close();return;}}
    finally{writing=false;if(saveRequest){busy(false);renderCrumbs();}}
  }
  function saveForEditor(win,request){
    return new Promise(async resolve=>{try{if(!request||!Array.isArray(request.files)||!request.files.length||request.files.length>4||!validName(request.stem)){resolve({ok:false,message:'Invalid revision package.'});return;}const opened=await openForEditor(win,{...request,resolve});if(!opened)resolve({ok:false,message:'SharePoint picker unavailable.'});}catch(e){resolve({ok:false,message:e.message});}});
  }
  async function restoreRevisionDestination(token){
 try{const k='aht:revision-destination:v1:'+clean(currentUser.id||currentUser.email||currentUser.name)+':'+clean(session.project.id)+':'+revisionTool;const saved=JSON.parse(localStorage.getItem(k)||'null');if(!saved||saved.drive!==session.drive.id||saved.root!==session.root.id||!Array.isArray(saved.path))return;for(const id of saved.path.slice(0,LIMIT_DEPTH-1)){if(token!==session.generation)return;const rows=await children(session.crumbs.at(-1).id);const folder=rows.find(x=>x.folder&&x.id===id);if(!folder)break;session.crumbs.push({id:folder.id,name:folder.name});}}catch(e){console.warn('Remembered revision destination unavailable',e);}
 }
 async function fetchRevisionFile(item,limit=MAX_FILE_BYTES){
 ensureCurrentAuthorization();if(!item?.id||!item.file||item.remoteItem||Number(item.size)>limit)throw Error('Invalid or oversized revision file.');
 await verifyStudio(session.editor);const token=await provider().getAccessToken();ensureCurrentAuthorization();
 const response=await fetch(ROOT_SITE+'drives/'+encodeURIComponent(session.drive.id)+'/items/'+encodeURIComponent(item.id)+'/content',{headers:{Authorization:'Bearer '+token}});
 if(!response.ok)throw Error('SharePoint download failed ('+response.status+').');const buffer=await response.arrayBuffer();if(buffer.byteLength>limit)throw Error('Revision file exceeds download limit.');return buffer;
 }
 async function searchRevisions(){
 const token=++session.generation;
 try{ensureCurrentAuthorization();if(!session.root)throw Error('Choose a project first.');busy(true);const q=clean(ui.search.value).toLowerCase(),queue=[{id:session.root.id,path:session.root.name,name:session.root.name,depth:0}],seen=new Set(),found=[];let count=0;
 while(queue.length&&count<LIMIT_ITEMS&&found.length<LIMIT_RESULTS){if(token!==session.generation)return;const f=queue.shift();if(seen.has(f.id))continue;seen.add(f.id);showStatus('Finding saved revisions… '+seen.size+' folders inspected');const rows=await children(f.id);count+=rows.length;
 for(const item of rows){if(item.folder&&f.depth<LIMIT_DEPTH)queue.push({id:item.id,name:item.name,path:f.path+' / '+item.name,depth:f.depth+1});else if(item.file&&item.name==='AHT_Revision.json'&&(!q||f.path.toLowerCase().includes(q))){try{const m=JSON.parse(new TextDecoder().decode(await fetchRevisionFile(item,1048576)));if(m.schema==='aht-drawing-revision-v1'&&m.tool===revisionTool&&clean(m.projectId)===clean(session.project.id))found.push({...item,revisionName:m.revision,displayPath:f.path,revisionPath:f.path});}catch(e){console.warn('Revision index skipped',e);}}}}
 if(token!==session.generation)return;found.sort((a,b)=>String(b.lastModifiedDateTime||'').localeCompare(String(a.lastModifiedDateTime||'')));renderItems(found,true);if(!found.length)messageRow('No matching saved revisions found.');showStatus(found.length+' matching revisions'+(queue.length?' (search limit reached; narrow search)':'')+'.');
 }catch(e){if(token===session.generation)showStatus(e.message,true);}finally{if(token===session.generation){busy(false);renderCrumbs();}}
 }
 async function openRevision(index){
 if(session.busy||writing)return;const token=++session.generation;try{ensureCurrentAuthorization();busy(true);renderCrumbs();showStatus('Reading saved revision index…');
 // Verify ancestry from the candidate folder to the authorized project root.
 const folderId=index.parentReference?.id;let id=folderId,visited=new Set();while(id!==session.root.id){if(!id||visited.has(id)||visited.size>=LIMIT_DEPTH)throw Error('Revision is outside the authorized project folder.');visited.add(id);const folder=await graph('/drives/'+encodeURIComponent(session.drive.id)+'/items/'+encodeURIComponent(id)+'?$select=id,name,folder,parentReference,remoteItem');if(!folder.folder||folder.remoteItem||folder.parentReference?.driveId!==session.drive.id)throw Error('Revision folder could not be verified.');id=folder.parentReference?.id;}
 const rows=await children(folderId);const exact=rows.find(x=>x.id===index.id&&x.name==='AHT_Revision.json');if(!exact)throw Error('Revision index has moved.');
 const m=JSON.parse(new TextDecoder().decode(await fetchRevisionFile(exact,1048576)));
 if(m.schema!=='aht-drawing-revision-v1'||m.tool!==revisionTool||clean(m.projectId)!==clean(session.project.id)||!Array.isArray(m.files))throw Error('This revision belongs to a different project or discipline.');
 const pick=kind=>{const list=m.files.filter(x=>x.kind===kind);if(list.length!==1)throw Error('Revision lacks a unique '+kind+' file.');const ref=list[0],item=rows.find(x=>x.id===ref.id&&x.name===ref.name&&Number(x.size)===Number(ref.size)&&x.file);if(!item)throw Error('Revision file missing or changed: '+ref.name);return item;};
 const source=pick('source'),work=pick('editable');if(!/\.pdf$/i.test(source.name)||!/\.json$/i.test(work.name))throw Error('Invalid revision file types.');
 if(!window.confirm('Open saved revision '+m.revision+'?\n\nThis replaces the current drawing and unsaved work. Save current changes first if needed.'))return;
 showStatus('Downloading matching clean PDF and editable work…');const [pdf,raw]=await Promise.all([fetchRevisionFile(source),fetchRevisionFile(work,MAX_FILE_BYTES)]);if(token!==session.generation)return;ensureCurrentAuthorization();
 const o=JSON.parse(new TextDecoder().decode(raw));if(pdf.byteLength<5||new TextDecoder().decode(pdf.slice(0,5))!=='%PDF-')throw Error('Saved source is not a PDF.');
 const editor=session.editor;if(typeof editor.AHTOpenSavedRevision!=='function')throw Error('Editor revision loader unavailable. Refresh dashboard.');
 writing=true;busy(true);showStatus('Verifying PDF identity and restoring editable work…');
 await editor.AHTOpenSavedRevision(new File([pdf],o.pdfName||m.sourceName||source.name,{type:'application/pdf'}),o);editor.AHTRememberOpenedRevision?.(m);writing=false;close();
 }catch(e){if(token===session.generation)showStatus(e.message||String(e),true);}finally{writing=false;if(token===session.generation){busy(false);renderCrumbs();}}
 }
 window.AHTProjectDocumentPicker=Object.freeze({openForEditor,saveForEditor,openRevisionForEditor:(win,tool)=>openForEditor(win,null,tool)});
})();
