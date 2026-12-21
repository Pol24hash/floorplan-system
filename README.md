# Floor Plan Workstation Inventory

## Run
```bash
# terminal 1
cd backend && npm install && npm run dev      # http://localhost:4000
# terminal 2
cd frontend && npm install && npm run dev     # http://localhost:5173
```
Needs Node 18+. Data is saved in `backend/data/stations.json` (back up this file).

## Use
- Click a box: info panel opens on the right (MAC, IP, workstation no., specs, remarks).
- Double-click a box: popup to add/edit/remove the station.
- Mouse wheel: zoom toward the cursor. Drag the background to pan.
- Remark logs: press "Remark logs" in the panel, pick a date, add as many logs as you need.
- Search box highlights matches (yellow). Red outline = duplicate IP/MAC. "Export CSV" downloads all stations.

## Change the floor plan
Edit `frontend/src/data/layout.js` only. Adding/removing stations never touches it.
