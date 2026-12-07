# Integrated Design Studio — isolated proof of concept
Branch-only development pilot; main and production unchanged. V0.20 passed unit and browser checks, including 8-sheet / 1,440-item synthetic fixture (189 ms reported load time). Hosted owner verification is implemented but disabled by default; no live SharePoint or Microsoft account test yet. The private local mode is not authentication. Do not expose the Codespace preview publicly or use confidential project drawings until access is verified. See the current acceptance guide and the historical changelog below.

## Run in a private Codespace
git switch pilot/integrated-design-studio
python3 -m http.server 8000 --bind 0.0.0.0
Keep port 8000 private. Open /tools/AHT_integrated_design_studio_pilot.html. Click Open Studio pilot. Use a synthetic or approved test PDF.

## Acceptance test
Open a multipage clean PDF; place KP and PIR, switch to Devices, place TV; verify position/zoom unchanged. Hide/lock layers, move a marker, undo/redo, save master. Export each discipline JSON; open exact clean PDF in standalone tool, load the matching JSON. Save standalone JSON and import into Studio (replace only that discipline). Reopen master against identical source PDF. Verify marker positions and fields on multiple pages.

## Historical initial limits (V0.1; superseded by later milestones)
Point devices only. Dedicated touch panels are supported by the Device Locations editor ON THIS BRANCH only; production does not yet recognize the new type. No coverage rendering, annotations, rotated work, merge, SharePoint or production authentication yet. Unsupported marker types are rejected rather than silently lost. Existing per-discipline metadata is carried through; marker-specific fields not editable in pilot are retained. Imported geometry must match exact source hash. Symbol geometry copied from baseline editors; future extraction into shared modules is deferred. Browser roundtrip testing required.

## V0.2 PDF export
Combined flat and layered exports, individual discipline PDFs and byte-identical clean source download. The existing AHT optional-content-group engine is reused without changes. Include removes Studio discipline content from the result; Start Visible only controls initial state. Existing source PDF content is not sanitized. Point symbols only; no coverage, drawing keys or room-label rendering yet. Test every page, toggling layers in Acrobat, source rotations and excluded content. Browser validation remains required.


## V0.3 — touch panels and mobile navigation
Adds a separate `touchpanel` device type, with TP symbol, wall/tabletop mounting, dimensions, rotation and dedicated PDF layer in the branch-only Device Locations editor. Studio defaults make to Crestron. Production remains unchanged; do not hand off touch panel JSON to production before the standalone support is released. Mobile taps place/select; drags pan; pinches zoom without placement. Touch dragging of existing markers remains a future improvement. Browser and iPhone validation required.


## V0.4 — drawing keys and device adjustments
Optional per-page key, grouped by discipline with device counts and symbols, four corner positions and scale. Screen keys follow visible disciplines; PDF keys follow included disciplines (combined key has its own optional content group). Individual PDFs receive individual keys. Master JSON preserves key settings; imported standalone drawingKey metadata remains independent and unchanged. New adjustment controls write native marker fields for mounting, width/height, and display label visibility/text. Keys are not yet drag-positionable or customizable per item. Test long keys and small pages before distributing. Coverage rendering remains deferred.


## V0.5 — illustrative coverage
PIR, wired occupancy and speaker coverage uses the standalone relative symbol-radius model. Individual range, angle, direction and visibility persist in native marker fields. Optional PDF coverage is separate from symbol layers and omitted with an excluded discipline. Not a verified sensor or acoustic model; Wi-Fi coverage awaits Wi-Fi integration. Corrected missing default Lighting/PIR screen icon scale. Validate display and PDF geometry with actual plans before release.


## V0.6 — matching revision packages and browser validation
Prepare local revision packages with one marked-up PDF, one native editable JSON, and a byte-identical clean source PDF. Master and each discipline use distinct revision names and existing discipline identifiers. The existing SharePoint picker accepts at most four files and one source/editable pair per manifest; plan separate folders per discipline rather than one oversized master manifest. No SharePoint writes or dashboard permission changes in this build. Branch-only browser CI generates a synthetic two-page PDF, exercises the Studio UI, checks genuine PDF layer names and opens exported JSON via the standalone editors' saved-revision entry points. Actual run results must be inspected before claiming success.


## V0.7 — local saved revision reopening and CI repair
The V0.6 unit job passed, but browser setup failed because `ubuntu-latest` resolved to Ubuntu 26.04, unsupported by Playwright 1.51.1. Pin browser runner to Ubuntu 24.04. Add one-step opening of a matching local clean PDF + master JSON; validate identity and work before replacing current state. Expose the same saved-revision callback as standalone editors for future authorized dashboard integration. Fix scale selector values. Browser tests now exercise correct and incorrect revision reopening. No SharePoint writes, no production changes; run results still required.


## V0.8 — Shades & Drapery integration
Native Shades V3 palette, two-click run placement, optional orthogonal snapping (Shift bypass), movement and endpoint adjustment; point head-end and outlet symbols. Existing native JSON tag and coordinates, per-discipline layers and keys, revision package. Legacy masters gain an empty Shades discipline. Unsupported overlays/notes and rotated work remain rejected. No estimated length display, continuous rubber-band preview, detailed sublayers or parity with every native editing control yet. CI covers native round-trip on the branch; verify before release. No production changes.


## V0.9 — Access Control integration
Native Access V3 symbols, categorized palette, opening ID/type, active opening, attached reader/lock/etc. links, room fields, system tags, hardware, side and comments. Deleting an opening detaches devices rather than deleting them. JSON validates opening references and unique codes, master migration adds empty Access to old revisions. Individual and combined PDF, key and revision package. Browser test includes opening/reader and native JSON round-trip. Dedicated door labels, door-group movement, schedules and advanced native annotations are not yet implemented. Branch only; validation still required.


## V0.10 — CCTV & Perimeter initial integration
CCTV native version 7 JSON, fixed/PTZ/fisheye/video intercom, multi-head poles with independent arm and aim settings, directional and 360 LiDAR, paired OmniTrax runs using orthogonal waypoints. Native coverage fields and independent optional coverage PDF layer. Route translation, native handoff, and prior master migration. Current limits: no route vertex editing, segment-style UI, per-type sublayer controls, complete legacy annotation import, or exact visual parity with every standalone control. Coverage is illustrative only. Automated tests expanded; results pending. No deployment.


## V0.11 — Wi-Fi initial integration
Sixth discipline. Reuses native Wi-Fi contour/obstruction engine. Native version 5 devices/walls/poles collections and scale field, four AP mounts, radio-specific ranges, combined view, AP icon size, shape soften/reset, line/rectangle/ellipse obstruction placement, imported freeform outlines, optional coverage PDF layer. Near-pole snapping and explicit current-page pole snapshots for handoff. Snapshots are not live links. Vector nested coverage zones approximate the standalone gradient presentation; shape handle editing, freeform drawing, synchronized pole updates and full standalone UI parity remain future work. Tests expanded; results pending. No production deployment.


## V0.12 — unified workflow and precision edits
Collapsible numbered workflow, compact AHT-blue styling, sticky active-discipline/sheet summary, searchable device palette, per-sheet layer counts, show all/solo/lock/unlock shortcuts, active-discipline-only selection, explicit all-discipline scale change with calibration warning. Save/export is one final section. Shared nudge, duplicate and bounded translation preserve native route/obstruction coordinates; duplicated openings have fresh codes and do not duplicate linked hardware. Drag redraws overlay without rebuilding sidebar, then refreshes at completion. Browser tests cover filter, duplicate, undo and layer shortcuts; no performance benchmark or production deployment yet.


## V0.13 — detailed PDF sublayers
V0.12 unit passed; browser test failed on an incorrect search expectation (two Discrete PIR variants). Corrected assertion. Add optional detailed groups for each discipline, separate include/start-visible controls, separate CCTV viewing fills/borders and LiDAR 360 fills/outlines, filtered drawing key and independent OCG definitions. Whole poles retain heads/arms and directional LiDAR arrows as a single symbol group. Flat exports print all included groups. Master JSON retains full editable work irrespective of PDF selections. Unit/browser checks expanded, including PDF OFF array and exclusion. Pending run verification; no production deployment.


## V0.14 — multi-device editing
Verified V0.13 unit and browser CI passed. Multi-selection uses composite discipline/id keys, only visible unlocked current-page markers, optional active-only scope. Click to toggle or select all eligible. Align native anchor X/Y to first selected, distribute anchors between endpoints, bounded group nudge preserving spacing and route/obstruction geometry. Undo covers each complete action. Explicit group mode; no group drag, bulk duplicate/delete or page copy yet. Browser and pure geometry tests added; run verification pending. No production deployment.


## V0.15 — group dragging and cross-page clipboard
V0.14 passed both CI jobs. Group drag starts from an already-selected device and uses one common bounded translation; a click without movement deselects that device. Copy selection, select destination sheet, then paste at a clicked location (upper-left group anchor). Copy retains native geometry and discipline, assigns fresh IDs, allocates unique door codes, maps included access-device links to copied openings and detaches links to uncopied openings. New AP names follow their new IDs. Clipboard is session-local, restricted to the same PDF, and cleared on drawing reopen. Pasting is blocked for locked/hidden disciplines, active-only violations, or oversized groups; one undo reverses the full action. Browser and pure tests expanded. No cross-document copying, system clipboard, or touch dragging. No production deployment.


## V0.16 — Wi-Fi shape and freeform obstruction editing
V0.15 passed unit and browser tests. Native 24-point coverage shaping now exposes on-sheet yellow handles and uses the original obstruction-aware updateHandle engine; one undo per drag. Shared shape remains common across radios, with independent radio distances. Freeform line and area placement by clicks, finish/cancel controls or Enter/Esc; native points preserved, duplicate/degenerate polygon checks, and editable vertices. Added browser regression and pure geometry checks. Off-sheet handles are hidden, not clamped; touch dragging remains unimplemented. Coverage remains illustrative. No production changes. Verification pending.


## V0.17 — Wi-Fi handle regression fix and SharePoint host adapter
V0.16 unit passed; browser failed because all coverage handles were beyond a small sheet. Use clipped visual handle positions and relative drag deltas against true RF boundary, matching standalone behavior. Native freeform x2/y2 references second vertex. Add explicit host adapter around existing project picker methods; no automatic installation, no cloud controls in direct local pilot, verify exact frame/origin and injected authorization on each operation. Master reopen and native revision package save use established picker signatures; local downloads unchanged. Adapter unit test uses fake picker and authorization only. The production host authorization and actual SharePoint end-to-end testing remain outstanding; no live writes or production changes. CI verification pending.


## V0.18 — owner-only hosted pilot rollout gate
V0.17 unit/browser checks passed. New server endpoint uses the existing Entra verifier and same single approved owner object ID as layered PDF, independently gated by AHT_STUDIO_PILOT_ENABLED=true (unset/false denies). Hosted hub entry, Studio startup and source load check the owner API through the dashboard bridge; picker checks Studio authorization at entry and Graph read/write/upload boundaries. Direct private local/Codespaces testing remains a separate synthetic-data mode. No token is deliberately passed to Studio. Static HTML/JS remain downloadable in the existing static-site architecture; this is owner-only hosted workflow gating, not code confidentiality or an independent SharePoint ACL. Master files need appropriate SharePoint permissions and production enablement is not authorized. API/deployment config, real identity and cloud integration not yet exercised. No merge or live deployment.


## V0.19 — performance and revision validation
V0.18 unit/browser CI passed. Cache screen symbol/coverage geometry by marker and settings signature, with page obstruction signature invalidating AP coverage; cache retains only last redraw entries. Coalesce drag redraws via requestAnimationFrame; final refresh synchronous. PDF export indexes markers by page, reuses detailed coverage results, builds filtered key state once. Validate full master before saving or preparing a revision package. Added synthetic 8-sheet 36x24-inch fixture with 1,440 markers (1,200 lighting, 160 AP, 80 obstructions); asserts page counts and master save contents, reports load timing. No real project performance claims; sharper zoom rendering remains outstanding. No hosted enablement, production merge or live writes. CI verification pending.


## V0.20 — zoom clarity and AHT visual consistency
V0.19 unit passed; browser script did not execute due to a duplicate stress-test variable. Fixed name and added browser script syntax checking in unit CI. Reviewed the Device Locations, CCTV and Wi-Fi markup source styles; match their right-side sidebar, branded logo/title treatment, numbered blue steps, compact teal editing controls and green outline export buttons. Studio keeps its unique discipline selector, collapsible sections and existing workflow. No broad redesign or new dependencies. Add viewport-bounded high-resolution PDF crop after zoom/pan settles, retain base canvas during motion, cancel obsolete renders, preserve SVG coordinates and cap canvas memory. Browser checks cover sidebar orientation/width/logo/overflow, zoom crop and stable marker count; visual screenshot review on actual Mac remains outstanding. Stress fixture validation pending. No production changes or live SharePoint uploads.


## V0.21 — hosted workflow acceptance and handoff readiness
V0.20 CI run 47778013916 passed both jobs (14 unit checks; stress fixture reported 189 ms load, 1,440 markers). No new design changes. Await Studio-specific source open callback in the existing picker instead of dispatching a generic file-input event and closing before render completion. Recheck owner access around source download; confirm source/revision replacement. Add browser integration using the actual host adapter in an iframe with a mock picker; denies unapproved startup, allows synthetic source open, saves master package, verifies source bytes and editable work, reopens after a local edit, rejects later save when access revoked. This is simulated, not Microsoft/Graph/SharePoint validation. Tests pending.


## V0.22 — hosted test syntax correction
V0.21 CI run 47781402078 stopped before executing tests: duplicate hb declaration in the added hosted browser scenario. Isolate that scenario in a separate lexical scope and give the stage bounds a descriptive name. No functional or visual changes. Verify new run before declaring hosted acceptance passed. V0.20 remains the last fully verified build. Production unchanged.
