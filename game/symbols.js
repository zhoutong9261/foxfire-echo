// Inline paths keep small game symbols crisp at every zoom level.
const art = {
  fox:'M2 2l7 5 3-3 3 3 7-5-2 11 2 2-10 8L2 15l2-2ZM4 6l2 7 5 3-3-5Zm16 0-4 5-3 5 5-3Zm-8 0-1 5 1 2 1-2Zm-2 12 2 2 2-2Z',
  hit:'M19 2h3v3L11 16l2 3-2 1-3-3-5 5-2-2 5-5-3-3 1-2 4 2Z M19 5 9 14l1 1Z',
  guard:'M12 1q5 4 10 4-1 13-10 18Q3 18 2 5q5 0 10-4Zm0 3L5 7q1 9 7 13 6-4 7-13Zm0 2 5 2q-1 6-5 10Z',
  rage:'M1 5 8 11l4-9 4 9 7-6-4 14H5ZM5 20h14v2H5Z',
  burn:'M13 1C14 7 5 7 7 14l-4-3C1 25 19 27 21 15q1-5-4-10 1 6-2 7 3-7-2-11Zm-1 12q5 5 0 8-5-2 0-8Z',
  stun:'M12 0l2 8 8-2-5 6 6 5-9-1-2 8-2-8-9 1 6-5-5-6 8 2Z',
  eclipse:'M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22Zm2 2a9 9 0 1 0 7 11 8 8 0 0 1-7-11Z',
  heart:'M12 22 3 13C-3 7 5-2 12 6 19-2 27 7 21 13Z',
  deck:'M2 6 6 5v14l2 2H6ZM7 3l4-1v17l2 3h-3L7 19Zm5 2 10-1 1 16-10 1Zm2 2 1 12 6-1-1-12Zm3 2 2 3-2 4-1-4Z',
  map:'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3Zm2 1v13l4-2V4Zm6-1v12l4 2V7Zm6 2v12l4-2V5Z',
  sound:'M1 9h4l6-5v16l-6-5H1Zm13-2q6 5 0 10l-1-2q3-3 0-6Zm3-4q11 9 0 18l-1-2q8-7 0-14Z',
  muted:'M1 9h4l6-5v16l-6-5H1Zm12 0 2-2 3 3 3-3 2 2-3 3 3 3-2 2-3-3-3 3-2-2 3-3Z',
  rest:'M1 13h22q-2 9-11 9T1 13Zm6-2C1 6 10 6 6 1q6 3 1 10Zm5 0C6 6 15 5 11 0q6 3 1 11Zm5 0c-6-5 3-5-1-10q6 3 1 10Z',
  forge:'M1 3q11 3 22 0l-2 4H3ZM6 7h3L8 22H4ZM15 7h3l2 15h-4ZM2 11h20v2H2ZM11 8h2v2h-2Z',
  elite:'M1 1l7 6h8l7-6-2 10-3 8-6 4-6-4-3-8Zm4 9 2 4h4Zm14 0-6 4h4Zm-11 8 4 2 4-2-4-2Z',
  battle:'M2 1h3l14 14 2-2 2 2-3 3 3 3-2 2-3-3-3 3-2-2 2-2L2 5Zm20 0v4l-7 7-3-3 7-8ZM8 13l3 3-2 3 1 2-2 2-2-3-3 3-2-2 3-3-3-3 2-2 2 2Z',
  check:'M1 12l3-3 5 5L20 3l3 3L9 20Z',
  next:'M2 11h15l-6-6 2-2 10 9-10 9-2-2 6-6H2Z',
  close:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7Z',
  petal:'M12 12C-3-3 27-3 12 12 27-3 27 27 12 12 27 27-3 27 12 12-3 27-3-3 12 12Z',
  reset:'M5 6a9 9 0 1 1-2 10l3-1a6 6 0 1 0 1-7l3 3H2V3Z'
};
function icon(name,size=24) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}"><path fill-rule="evenodd" fill="currentColor" d="${art[name==='boss'?'rage':name]}"/></svg>`;
}
function sprite(id,size) {
  return `<span class="spirit s${id}" style="width:${size}px;height:${size}px;background-position:${id%3*50}% ${Math.floor(id/3)*100}%"></span>`;
}
