// Gives the .exe the program's name, version and icon. node tools/brand.mjs in.exe out.exe version icon.png
import fs from 'node:fs'; import * as PE from 'pe-library'; import * as RE from 'resedit';
export function brand(from, to, version, icon) {
  const exe = PE.NtExecutable.from(fs.readFileSync(from), { ignoreCert: true }), res = PE.NtExecutableResource.from(exe), png = fs.readFileSync(icon);
  const group = RE.Resource.IconGroupEntry.fromEntries(res.entries)[0]; RE.Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, [RE.Data.RawIconItem.from(png, 256, 256, 32)]);
  const vi = RE.Resource.VersionInfo.fromEntries(res.entries)[0], lang = vi.getAllLanguagesForStringValues()[0], n = version.match(/\d+/g).slice(0, 3).map(Number); vi.setFileVersion(n[0], n[1], n[2], 0, lang.lang); vi.setProductVersion(n[0], n[1], n[2], 0, lang.lang);
  vi.setStringValues(lang, { FileDescription: 'Family Name Reader', ProductName: 'Family Name Reader', InternalName: 'Family Name Reader', OriginalFilename: 'Family Name Reader.exe', ProductVersion: version, CompanyName: 'Family Name Reader project', LegalCopyright: 'Includes Electron (MIT) and other open source parts' }); vi.outputToResourceEntries(res.entries);
  res.outputResource(exe); fs.writeFileSync(to, Buffer.from(exe.generate()));
}
if (process.argv[1]?.endsWith('brand.mjs')) brand(...process.argv.slice(2));
