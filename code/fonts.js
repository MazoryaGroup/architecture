// Bundle optional web fonts only when their licensed files are present.
const files = import.meta.glob("../fonts/{Morabba,Impact,Arial}.woff2", {
  eager: true, query: "?url", import: "default",
});
for (const path in files) {
  const name = path.split("/").pop().split(".")[0];
  document.fonts.add(new FontFace(name, 'url("' + files[path] + '")', { display: "swap" }));
}
