# Studio private beta — V0.23 / dashboard V0.14.92

Selective release from the current main. Existing standalone editors and document picker are unchanged. Studio owner authorization uses the existing signed Entra token, exact approved owner object ID, and optional AHT_STUDIO_PILOT_ENABLED=false shutdown switch. Static source is not confidential; no client drawing data is shipped. Production Studio is accessible through the dashboard only. SharePoint Studio open/save is intentionally disabled; local clean PDFs, master JSON, and exports are supported. The existing standalone Device Locations editor does not support touchpanel markers; retain these in Studio master files.

## V0.24 / dashboard V0.14.93

Owner-only Studio beta: auto-open after verified dashboard authorization, compact sidebar and Save / Export modal, right-click copy/paste and object commands, CCTV direct aim/reach/angle handles and independent view border/fill/extended range, active Wi-Fi AP selection and foreground shape handles. SharePoint remains disabled. Standalone editors are unchanged.

## V0.25 / dashboard V0.14.94

Relative whole-number visual sliders retain native saved values; direct symbol rotation, size and dimension handles, editable PIR coverage color and opacity, same-type appearance updates, and per-sheet movable/resizable drawing keys. Studio markup includes new/remove/relocate, arrow notes and areas. Studio master JSON and layered PDF preserve annotations; Wi-Fi standalone JSON carries annotations as Studio-only metadata. Lighting/PIR standalone gains independent coverage color and opacity. Owner gate and SharePoint isolation are unchanged.

## V0.26 / dashboard V0.14.95

Studio-only markup parity: larger geometry-fitted palette previews for all disciplines; native-style revision icons; curved relocation with independent endpoints and bend; drag-to-draw areas and notes, dashed shaded areas, movable labels, note text/fill/opacity/line/head controls and individual arrow removal. Contextual equipment details and same-type markup appearance/color updates. No standalone editor or SharePoint changes.

## V0.27 / dashboard V0.14.96

Private Studio only: aligned size and rotation handles, curve midpoint control, drawing-local customization (name, lettering, fill, border, text color), distinct key rows and unchanged coverage. Standalone editors retain their current versions; custom appearance is a Studio feature.

## V0.28 / dashboard V0.14.97

Studio only: compact zoom-stable selection handles; Senstar paired-run icon, rounded screen/PDF geometry, independent editable route waypoints; drawing completion dock for Senstar and freeform Wi-Fi obstructions.

## V0.29 / dashboard V0.14.98

Studio-only eight-step navigation (Open, Discipline, Place, Adjust, Bulk, Layers, Key, Export), fixed Select/Undo/Redo and page picker; independently scrolling collapsible settings. Existing multi-selection and same-type controls moved to Bulk, no change to saved document structure or standalone tools.

## V0.30 / dashboard V0.14.99

Studio-only AP parity: clear mount symbols, independent green/yellow/red coverage radius controls, optional direction/shape handles, all-sheet coverage visibility and matching-type settings. Coverage is conceptual, not an RF prediction; obstructions remain in Wi-Fi. Optional first-symbol size matching remembers the chosen type size for this drawing. Persistent same-sheet, same-discipline groups move together and can be ungrouped or copied; the master JSON preserves both grouping and AP shape. Standalone tools are unchanged and may not recognize Studio-only shape/group metadata.

## V0.31 / dashboard V0.15.00

Studio-only independent on-plan coverage controls: yellow direction handle with centre line, white viewing-angle handle, and blue square distance handle for cameras (including individual pole heads), PIRs, directional speakers and wall APs. LiDAR direction and length are independent; omnidirectional objects only expose applicable range controls. Wi-Fi heat-map directional APs receive the visible direction handle while preserving their native RF shape editing. Selection controls do not appear in exported PDFs. Standalone editors unchanged.

## V0.32 / dashboard V0.15.01

TV and monitor callouts move independently of the device body, resize using a corner handle or sidebar slider, and support editable text, independent ink color, leader visibility, hide/show and reset. Callout geometry participates in undo/redo, master JSON and device JSON; shared geometry is used by PDF exports. Owner gate, existing SharePoint isolation and standalone editor source are unchanged. Standalone editors may ignore new optional color and leader fields.

## V0.33 / dashboard V0.15.02

Optional object-attached notes across all six disciplines, separate from existing standalone annotation objects. Notes have relative position, size, text, color, fill, arrow and individual visibility; global visibility is saved in the master. Manufacturer and model appear in native SVG hover titles. Notes use their own PDF optional-content layer per included discipline, with independent export include and initial-visibility controls. Flat exports include individually visible notes when requested. Master and discipline JSON preserve note metadata; older standalone editors may ignore or discard it. Existing authorization and SharePoint configuration unchanged.

## V0.34 / dashboard V0.15.03

Expandable device-category sublayers across all six disciplines, individual coverage and annotation visibility, visible/total sheet counts, seven built-in visibility presets and up to 30 custom named views in master JSON. Visibility changes are undoable and do not change locks or marker data. Hidden parent device groups suppress their coverage and attached notes; global toggles remain independent. Selecting a placement tool reveals its group. The on-screen key reflects visible objects; Match visible sublayers configures detailed PDF export without changing the drawing. Existing standalone files and SharePoint authorization/configuration are unchanged. Older master JSON defaults to all groups visible.

## V0.35 / dashboard V0.15.04

Step 1 supports a batch of up to 30 local JSON files (100 MB total) against the currently open exact clean PDF. Each standalone file or master discipline is reviewed with Merge, Replace or Skip. Populated and locked disciplines default to Skip; empty unlocked disciplines with incoming objects default to Merge. Merge preserves coordinates and existing settings, remaps incoming conflicting internal IDs, groups and door references, warns about same-type/location overlaps, and blocks incompatible calibration or duplicate door codes. Replace and overlap require acknowledgment; invalid files are listed and explicitly excluded. The whole selected batch is applied atomically with one Undo/Redo operation. Master rows preserve the current view and presets; a single master file can instead restore the full session after confirmation. Existing SharePoint open/save workflows and standalone formats are unchanged. Merges append, not deduplicate or reconcile different underlying PDFs.

## V0.36 — drawing key and CCTV extended appearance
- Attached-object note editor uses stacked, contained textarea sizing.
- Camera and non-LiDAR pole-head extended viewing areas now expose matching/custom color, opacity (blank = automatic) and dashed outline; native fields persist in existing CCTV JSON. Main viewing area retains its own appearance and geometry.
- Drawing key has independent visibility, automatic, automatic with edits, and manual selection; edit descriptions, row inclusion and order within a discipline, add palette/custom-symbol entries even without a placed device, hide quantities, and scope overrides to the current sheet or all sheets. Counts remain per-page. Visibility and PDF inclusion still filter rows. Master JSON/revisions preserve the advanced key settings; standalone JSON contracts remain unchanged.
- Existing standalone editors, authorization and cloud integration are unchanged.
