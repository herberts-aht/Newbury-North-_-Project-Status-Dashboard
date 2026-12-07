# Integrated Design Studio — first Mac test
## Scope
Isolated branch pilot only. No production deployment or live SharePoint changes. Begin with a synthetic or explicitly approved nonconfidential clean PDF. No new design overhaul for this first review. Current version V0.23; check its CI status before testing. V0.20 passed full automated regression and large synthetic drawing fixture.
## Start
In a private GitHub Codespace for this repository:
```powershell
git fetch origin
git switch pilot/integrated-design-studio
git pull --ff-only origin pilot/integrated-design-studio
python3 -m http.server 8000 --bind 0.0.0.0
```
Keep port 8000 Private in the Ports tab. Open the private forwarded URL in the browser, then append /tools/AHT_integrated_design_studio_pilot.html. Click Open Studio pilot. If 8000 is occupied by an existing server, use its existing private forwarded URL only if it serves this branch; otherwise use a different private port. Stop the server with Ctrl+C when finished. Do not switch an existing Codespace with uncommitted work; create a separate private Codespace instead. Local testing does not require live SharePoint.
## First practical walkthrough
1. Open a clean multipage PDF, fit, zoom and pan. Check actual rendering clarity and the familiar right-hand workflow.
2. Place a keypad/PIR, Crestron touch panel/TV, shade run, opening/reader, camera pole and outdoor AP on one page. Switch disciplines without moving the view.
3. Hide and lock disciplines, align and group-move items, copy a group to another sheet and undo.
4. Select a Wi-Fi AP. Its coverage handles are enabled by default; use Adjust selected AP coverage to jump to the red/orange/yellow ranges. Drag handles around dead spots, change each colored range independently, then add a freeform obstruction. Check native geometry and undo. Shape dragging is shared across colors/radios as in the standalone tool; numeric ranges remain independent per radio.
   At high zoom, pause briefly for the viewport-resolution PDF to render; inspect text and markers and pan to verify alignment.
5. Save master JSON and clean source. Reopen the matching pair. Export combined layered PDF with selected sublayers and inspect in Acrobat.
6. Prepare a matching discipline package. Use the branch's standalone editor with the exact clean PDF and exported JSON; save a revision and import it back into Studio. Verify other disciplines stay unchanged.
## Confirm before hosted rollout
Live account authorization and SharePoint read/save/reopen have NOT been validated. AHT_STUDIO_PILOT_ENABLED defaults off. Do not enable it in production until explicit approval, permission review and safe test-folder validation. Master revisions require owner-appropriate SharePoint ACLs; a shared project folder is not automatically private. Test only in an approved private destination; native handoff packages may be shared separately with authorized engineers. The touchpanel type is supported in the branch Device Locations editor only until that standalone change is released. Unsupported native annotations/extra rotations are rejected, not silently discarded. Coverage is illustrative, not measured. Some native controls and drawing key customization remain incomplete; touch-based device dragging is not supported. Visual browser metrics are not a substitute for actual Mac review.
