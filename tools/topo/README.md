# Topo-Werkzeuge (#313)

Hilfsskripte zum Einpflegen von Topos – nicht Teil der App.
Ablauf und Format: [docs/TOPO_WORKFLOW.md](../../docs/TOPO_WORKFLOW.md)

```bash
pip install -r tools/topo/requirements.txt
python tools/topo/grid.py topos/<Gebiet>/<Sektor>/wand.jpg
python tools/topo/preview.py topos/<Gebiet>/<Sektor>/topo.json
python tools/topo/import_topo.py topos/<Gebiet>/<Sektor>/topo.json --dry-run
```
