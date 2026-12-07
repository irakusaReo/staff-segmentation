"""Bulk registration spreadsheets: the blank template (with dropdowns) and a sample upload, from gen_data's bulkSample."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "templates")


def build(data):
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill
        from openpyxl.worksheet.datavalidation import DataValidation
    except ImportError:
        print("openpyxl not installed: kept the existing assets/templates/*.xlsx")
        return
    os.makedirs(OUT, exist_ok=True)
    cols = data["bulkSample"]["cols"]
    tl_names = sorted({t["name"] for t in data["tls"]})
    regions = sorted({s["region"] for s in data["staff"]})
    lists = {"Gender": ["Male", "Female"], "PLWD": ["Yes", "No"], "RSO/CCD": ["Yes", "No"], "Region": regions, "Role": data["roles"],
             "Call Centre": data["centres"], "Team Leader": tl_names, "Device": ["Laptop", "VDI"], "Band": ["G", "H", "I"],
             "Contract": ["FTE", "FTC"], "Work Mode": ["WFH", "WFO"], "Initial Status": [s for s in data["statuses"] if s != "Exited"]}

    def book(rows):
        wb = Workbook()
        ws = wb.active
        ws.title = "New staff"
        ws.append(cols)
        for c in ws[1]:
            c.font = Font(bold=True, color="FFFFFF")
            c.fill = PatternFill("solid", fgColor="2E8B2E")
        for r in rows:
            ws.append(r)
        for i, c in enumerate(cols):
            ws.column_dimensions[ws.cell(1, i + 1).column_letter].width = max(14, len(c) + 4)
        ls = wb.create_sheet("Lists")
        for j, (k, vals) in enumerate(lists.items()):
            ls.cell(1, j + 1, k).font = Font(bold=True)
            for i, v in enumerate(vals):
                ls.cell(i + 2, j + 1, v)
            col = ls.cell(1, j + 1).column_letter
            dv = DataValidation(type="list", formula1=f"=Lists!${col}$2:${col}${len(vals) + 1}", allow_blank=True)
            ws.add_data_validation(dv)
            letter = ws.cell(1, cols.index(k) + 1).column_letter
            dv.add(f"{letter}2:{letter}1000")
        return wb

    book([]).save(os.path.join(OUT, "staff-register-template.xlsx"))
    book(data["bulkSample"]["rows"]).save(os.path.join(OUT, "sample-new-joiners.xlsx"))
