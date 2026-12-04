import { jobEstimate } from "./plan";
import type { Project } from "./types";

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(name: string, text: string, type = "text/plain") {
  downloadBlob(name, new Blob([text], { type }));
}

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "part";
}

export function pdfReport(project: Project) {
  const est = jobEstimate(project);
  const lines = [
    "CAD WORKBENCH  ·  DIMENSION SHEET",
    project.name,
    `Distribution: ${project.distribution}`,
    `Material callout: ${project.materialCallout}`,
    `Source: ${project.sourceLabel}`,
    "",
    "DIMENSIONS",
    ...project.dimensions.map((d) => {
      const who = d.enteredBy ? `   Entered by ${d.enteredBy}` : "";
      return `${d.name}  ${d.value} mm  ${d.tolerance}  ${d.status}${who}`;
    }),
    "",
    "NOTES",
    ...project.assumptions.map((a) => a.text),
    "",
    `Print material ${est.mat.name}  ${est.mat.nozzle} / ${est.mat.bed} C`,
    `Printer ${est.printer.name}`,
    "This sheet is a workstation record. It is not a released engineering drawing.",
  ];
  downloadText(`${slug(project.name)}-dimensions.pdf`, buildPdf(lines), "application/pdf");
}

function buildPdf(lines: string[]) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const body = ["BT", "/F1 11 Tf", "48 760 Td", "14 TL"];
  lines.slice(0, 46).forEach((line) => {
    body.push(`(${esc(line.slice(0, 110))}) Tj`, "T*");
  });
  body.push("ET");
  const stream = body.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n`;
  out += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return out;
}

export function downloadStep(project: Project) {
  const est = jobEstimate(project);
  const L = est.fp.w;
  const W = est.fp.d;
  const H = est.fp.h;
  downloadText(`${slug(project.name)}-envelope.step`, stepBox(project.name, L, W, H), "application/step");
}

export function downloadPlan3mf(project: Project) {
  const est = jobEstimate(project);
  const meshes: string[] = [];
  let objectId = 1;
  const items: string[] = [];
  est.packed.forEach((plate, plateIndex) => {
    plate.forEach((part) => {
      const tris = boxMesh(part.w, part.d, est.fp.h);
      meshes.push(
        `<object id="${objectId}" type="model" name="${xml(part.name)}"><mesh><vertices>${tris.vertices}</vertices><triangles>${tris.triangles}</triangles></mesh></object>`,
      );
      items.push(
        `<item objectid="${objectId}" transform="1 0 0 0 1 0 0 0 1 ${part.x.toFixed(3)} ${part.y.toFixed(3)} ${plateIndex * (est.fp.h + 5)}"/>`,
      );
      objectId += 1;
    });
  });
  if (!meshes.length) {
    const tris = boxMesh(est.fp.w, est.fp.d, est.fp.h);
    meshes.push(
      `<object id="1" type="model" name="${xml(project.name)}"><mesh><vertices>${tris.vertices}</vertices><triangles>${tris.triangles}</triangles></mesh></object>`,
    );
    items.push(`<item objectid="1"/>`);
  }
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Title">${xml(project.name)}</metadata>
<metadata name="Application">CAD Workbench</metadata>
<resources>${meshes.join("")}</resources>
<build>${items.join("")}</build>
</model>`;
  const blob = zipStore([
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    },
    { name: "3D/3dmodel.model", data: model },
  ]);
  downloadBlob(`${slug(project.name)}-plan.3mf`, blob);
}

function xml(s: string) {
  return s.replace(/&/g, "&" + "amp;").replace(/</g, "&" + "lt;").replace(/"/g, "&" + "quot;");
}

function boxMesh(w: number, d: number, h: number) {
  const v = [
    [0, 0, 0],
    [w, 0, 0],
    [w, d, 0],
    [0, d, 0],
    [0, 0, h],
    [w, 0, h],
    [w, d, h],
    [0, d, h],
  ];
  const faces = [
    [0, 2, 1],
    [0, 3, 2],
    [4, 5, 6],
    [4, 6, 7],
    [0, 1, 5],
    [0, 5, 4],
    [1, 2, 6],
    [1, 6, 5],
    [2, 3, 7],
    [2, 7, 6],
    [3, 0, 4],
    [3, 4, 7],
  ];
  return {
    vertices: v.map((p) => `<vertex x="${p[0].toFixed(3)}" y="${p[1].toFixed(3)}" z="${p[2].toFixed(3)}"/>`).join(""),
    triangles: faces.map((f) => `<triangle v1="${f[0]}" v2="${f[1]}" v3="${f[2]}"/>`).join(""),
  };
}

function zipStore(files: { name: string; data: string }[]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = enc.encode(file.name);
    const data = enc.encode(file.data);
    const crc = crc32(data);
    const local = concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      name,
      data,
    ]);
    parts.push(local);
    central.push(
      concat([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(crc),
        u32(data.length),
        u32(data.length),
        u16(name.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        name,
      ]),
    );
    offset += local.length;
  }
  const cd = concat(central);
  const eocd = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(cd.length),
    u32(offset),
    u16(0),
  ]);
  return new Blob([concat([...parts, cd, eocd])], { type: "model/3mf" });
}

function crc32(data: Uint8Array) {
  let c = ~0;
  for (let i = 0; i < data.length; i += 1) {
    c ^= data[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function u16(n: number) {
  return new Uint8Array([n & 255, (n >>> 8) & 255]);
}
function u32(n: number) {
  return new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
}
function concat(parts: Uint8Array[]) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function n(value: number) {
  return value.toFixed(4);
}

function stepBox(name: string, L: number, W: number, H: number) {
  const safe = name.replace(/'/g, "");
  return `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('CAD Workbench envelope solid'),'2;1');
FILE_NAME('${safe}.step','2026-12-04T15:00:00',('CAD Workbench'),('AM CAD Workbench'),'Wingman','Wingman','');
FILE_SCHEMA(('CONFIG_CONTROL_DESIGN'));
ENDSEC;
DATA;
#1=APPLICATION_CONTEXT('configuration controlled 3d designs of mechanical parts and assemblies');
#2=APPLICATION_PROTOCOL_DEFINITION('international standard','config_control_design',1994,#1);
#3=PRODUCT_CONTEXT(' ',#1,'mechanical');
#4=PRODUCT('${safe}','${safe}','envelope solid from confirmed overall dimensions',(#3));
#5=PRODUCT_DEFINITION_FORMATION('',' ',#4);
#6=PRODUCT_DEFINITION_CONTEXT('part definition',#1,'design');
#7=PRODUCT_DEFINITION('',' ',#5,#6);
#8=PRODUCT_DEFINITION_SHAPE('',' ',#7);
#9=SHAPE_DEFINITION_REPRESENTATION(#8,#10);
#10=ADVANCED_BREP_SHAPE_REPRESENTATION('',(#11,#40),#41);
#11=MANIFOLD_SOLID_BREP('${safe}',#12);
#12=CLOSED_SHELL('',(#13,#14,#15,#16,#17,#18));
#13=ADVANCED_FACE('',(#19),#20,.F.);
#14=ADVANCED_FACE('',(#21),#22,.T.);
#15=ADVANCED_FACE('',(#23),#24,.F.);
#16=ADVANCED_FACE('',(#25),#26,.T.);
#17=ADVANCED_FACE('',(#27),#28,.F.);
#18=ADVANCED_FACE('',(#29),#30,.T.);
#19=FACE_OUTER_BOUND('',#31,.T.);
#21=FACE_OUTER_BOUND('',#32,.T.);
#23=FACE_OUTER_BOUND('',#33,.T.);
#25=FACE_OUTER_BOUND('',#34,.T.);
#27=FACE_OUTER_BOUND('',#35,.T.);
#29=FACE_OUTER_BOUND('',#36,.T.);
#31=EDGE_LOOP('',(#50,#51,#52,#53));
#32=EDGE_LOOP('',(#54,#55,#56,#57));
#33=EDGE_LOOP('',(#58,#59,#60,#61));
#34=EDGE_LOOP('',(#62,#63,#64,#65));
#35=EDGE_LOOP('',(#66,#67,#68,#69));
#36=EDGE_LOOP('',(#70,#71,#72,#73));
#20=PLANE('',#80);
#22=PLANE('',#81);
#24=PLANE('',#82);
#26=PLANE('',#83);
#28=PLANE('',#84);
#30=PLANE('',#85);
#40=AXIS2_PLACEMENT_3D('',#100,#101,#102);
#41=GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNIT_ASSIGNED_CONTEXT((#42,#43,#44)) REPRESENTATION_CONTEXT('NONE','NONE');
#42=(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.));
#43=(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.));
#44=(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT());
#100=CARTESIAN_POINT('',(0.,0.,0.));
#101=DIRECTION('',(0.,0.,1.));
#102=DIRECTION('',(1.,0.,0.));
#110=CARTESIAN_POINT('',(0.,0.,0.));
#111=CARTESIAN_POINT('',(${n(L)},0.,0.));
#112=CARTESIAN_POINT('',(${n(L)},${n(W)},0.));
#113=CARTESIAN_POINT('',(0.,${n(W)},0.));
#114=CARTESIAN_POINT('',(0.,0.,${n(H)}));
#115=CARTESIAN_POINT('',(${n(L)},0.,${n(H)}));
#116=CARTESIAN_POINT('',(${n(L)},${n(W)},${n(H)}));
#117=CARTESIAN_POINT('',(0.,${n(W)},${n(H)}));
#120=VERTEX_POINT('',#110);
#121=VERTEX_POINT('',#111);
#122=VERTEX_POINT('',#112);
#123=VERTEX_POINT('',#113);
#124=VERTEX_POINT('',#114);
#125=VERTEX_POINT('',#115);
#126=VERTEX_POINT('',#116);
#127=VERTEX_POINT('',#117);
#130=DIRECTION('',(1.,0.,0.));
#131=DIRECTION('',(0.,1.,0.));
#132=DIRECTION('',(0.,0.,1.));
#133=VECTOR('',#130,1.);
#134=VECTOR('',#131,1.);
#135=VECTOR('',#132,1.);
#140=LINE('',#110,#133);
#141=LINE('',#111,#134);
#142=LINE('',#113,#133);
#143=LINE('',#110,#134);
#144=LINE('',#114,#133);
#145=LINE('',#115,#134);
#146=LINE('',#117,#133);
#147=LINE('',#114,#134);
#148=LINE('',#110,#135);
#149=LINE('',#111,#135);
#150=LINE('',#112,#135);
#151=LINE('',#113,#135);
#160=EDGE_CURVE('',#120,#121,#140,.T.);
#161=EDGE_CURVE('',#121,#122,#141,.T.);
#162=EDGE_CURVE('',#123,#122,#142,.T.);
#163=EDGE_CURVE('',#120,#123,#143,.T.);
#164=EDGE_CURVE('',#124,#125,#144,.T.);
#165=EDGE_CURVE('',#125,#126,#145,.T.);
#166=EDGE_CURVE('',#127,#126,#146,.T.);
#167=EDGE_CURVE('',#124,#127,#147,.T.);
#168=EDGE_CURVE('',#120,#124,#148,.T.);
#169=EDGE_CURVE('',#121,#125,#149,.T.);
#170=EDGE_CURVE('',#122,#126,#150,.T.);
#171=EDGE_CURVE('',#123,#127,#151,.T.);
#50=ORIENTED_EDGE('',*,*,#160,.T.);
#51=ORIENTED_EDGE('',*,*,#161,.T.);
#52=ORIENTED_EDGE('',*,*,#162,.F.);
#53=ORIENTED_EDGE('',*,*,#163,.F.);
#54=ORIENTED_EDGE('',*,*,#164,.F.);
#55=ORIENTED_EDGE('',*,*,#167,.T.);
#56=ORIENTED_EDGE('',*,*,#166,.T.);
#57=ORIENTED_EDGE('',*,*,#165,.F.);
#58=ORIENTED_EDGE('',*,*,#160,.F.);
#59=ORIENTED_EDGE('',*,*,#168,.T.);
#60=ORIENTED_EDGE('',*,*,#164,.T.);
#61=ORIENTED_EDGE('',*,*,#169,.F.);
#62=ORIENTED_EDGE('',*,*,#161,.F.);
#63=ORIENTED_EDGE('',*,*,#169,.T.);
#64=ORIENTED_EDGE('',*,*,#165,.T.);
#65=ORIENTED_EDGE('',*,*,#170,.F.);
#66=ORIENTED_EDGE('',*,*,#162,.T.);
#67=ORIENTED_EDGE('',*,*,#170,.T.);
#68=ORIENTED_EDGE('',*,*,#166,.F.);
#69=ORIENTED_EDGE('',*,*,#171,.F.);
#70=ORIENTED_EDGE('',*,*,#163,.T.);
#71=ORIENTED_EDGE('',*,*,#171,.T.);
#72=ORIENTED_EDGE('',*,*,#167,.F.);
#73=ORIENTED_EDGE('',*,*,#168,.F.);
#80=AXIS2_PLACEMENT_3D('',#110,#200,#130);
#81=AXIS2_PLACEMENT_3D('',#114,#201,#130);
#82=AXIS2_PLACEMENT_3D('',#110,#202,#130);
#83=AXIS2_PLACEMENT_3D('',#113,#203,#130);
#84=AXIS2_PLACEMENT_3D('',#110,#204,#131);
#85=AXIS2_PLACEMENT_3D('',#111,#205,#131);
#200=DIRECTION('',(0.,0.,-1.));
#201=DIRECTION('',(0.,0.,1.));
#202=DIRECTION('',(0.,-1.,0.));
#203=DIRECTION('',(0.,1.,0.));
#204=DIRECTION('',(-1.,0.,0.));
#205=DIRECTION('',(1.,0.,0.));
ENDSEC;
END-ISO-10303-21;
`;
}
