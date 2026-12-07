/* Remove AutoCAD-generated SHX text comment markers and detached popup
   annotations from exported PDF copies.
   Do not flatten pages, strip real comments, change layers, or alter source bytes.
   The SHX glyphs themselves are already drawn in the page content. */
(function(root){
  'use strict';
  function removeAutoCADSHX(doc, PDFLib){
    const {PDFName, PDFArray, PDFDict, PDFString, PDFHexString} = PDFLib;
    const name = value => PDFName.of(value);
    const context = doc.context;
    let removed = 0;
    for (const page of doc.getPages()) {
      // Resolve direct or indirect annotation arrays and dictionaries. Avoid
      // normalizing page content or deleting indirect objects shared elsewhere.
      const annots = context.lookup(page.node.get(name('Annots')));
      if (!(annots instanceof PDFArray)) continue;
      const candidates = [];
      let count = 0;
      for (let i = 0; i < annots.size(); i++) {
        const entry = annots.get(i);
        const annot = context.lookup(entry);
        const title = annot instanceof PDFDict && context.lookup(annot.get(name('T')));
        const subtype = annot instanceof PDFDict && context.lookup(annot.get(name('Subtype')));
        const isSHX = subtype === name('Square') &&
          (title instanceof PDFString || title instanceof PDFHexString) &&
          title.decodeText().trim() === 'AutoCAD SHX Text';
        // Match both the specific producer title and annotation subtype.
        // Retain every other annotation, including real square markups.
        if (isSHX) count++;
        else candidates.push({entry,annot,subtype});
      }
      // Previously cleaned PDFs can still contain popup annotations pointing
      // at old comments/circles that are no longer in this page's Annots array.
      // Acrobat may follow those Parent references and display the deleted
      // markup. Keep a popup only when its non-popup parent is still on this
      // page after the SHX filter. Object identity handles indirect references.
      const activeParents = new Set(candidates.filter(x=>x.annot instanceof PDFDict &&
        x.subtype !== name('Popup')).map(x=>x.annot));
      const keep = context.obj([]);
      for (const {entry,annot,subtype} of candidates) {
        if (subtype === name('Popup') &&
            !activeParents.has(context.lookup(annot.get(name('Parent'))))) {
          count++;
        } else keep.push(entry);
      }
      if (!count) continue;
      if (keep.size()) page.node.set(name('Annots'), keep);
      else page.node.delete(name('Annots'));
      removed += count;
    }
    return removed;
  }
  root.AHTPdfAnnotationCleanup = Object.freeze({removeAutoCADSHX});
})(typeof window !== 'undefined' ? window : globalThis);
