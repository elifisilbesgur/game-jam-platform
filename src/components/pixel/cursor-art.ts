// Piksel imleç şekilleri: her karakter bir piksel. "#" koyu dış çizgi, "." saydam.
// Tarayıcının kendi imleci (CSS `cursor`) olarak kullanılır; bu yüzden fareyle arasında gecikme olmaz.

export type CursorName = "arrow" | "hand" | "joystick" | "camera" | "trophy" | "book";

export const CURSOR_COLORS: Record<string, string> = {
  // Tonlar bilerek soluktur: imleç sayfanın önüne geçmez.
  "#": "#2a2546",
  o: "#d3cfe6",
  g: "#a9c97a",
  p: "#cf7f96",
  y: "#d1b16c",
  v: "#7d74bd",
  c: "#86bfca",
  b: "#7d6047",
  l: "#a49cc9",
};

/** `hot`: tıklama noktası (piksel ızgarasında). */
export const CURSORS: Record<CursorName, { hot: [number, number]; rows: string[] }> = {
  arrow: {
    hot: [0, 0],
    rows: ["#...........", "##..........", "#o#.........", "#oo#........", "#ooo#.......", "#oooo#......", "#ooooo#.....", "#oooooo#....", "#ooooooo#...", "#oooooooo#..", "#ooooo####..", "#oo#oo#.....", "#o#.#oo#....", "##..#oo#....", ".....##....."],
  },
  hand: {
    hot: [3, 0],
    rows: ["...##.......", "..#oo#......", "..#oo#......", "..#oo#......", "..#oo###....", "..#oo#oo##..", "..#oo#oo#o#.", "##.#oooooo#.", "#o##oooooo#.", "#ooooooooo#.", ".#oooooooo#.", "..#ooooooo#.", "...#oooooo#.", "...#gggggg#.", "...########."],
  },
  joystick: {
    hot: [5, 1],
    rows: ["....####....", "...#pppp#...", "...#popp#...", "...#pppp#...", "....####....", "....#oo#....", "....#oo#....", "....#oo#....", "..########..", ".#gggggyyg#.", ".#gggggggg#.", "############", "#vvvvvvvvvv#", "############"],
  },
  camera: {
    hot: [5, 5],
    rows: ["....####....", "...#oooo#...", "############", "#vvvvvvvvyv#", "#vvv####vvv#", "#vv#cccc#vv#", "#vv#cocc#vv#", "#vv#cccc#vv#", "#vvv####vvv#", "#vvvvvvvvvv#", "############"],
  },
  trophy: {
    hot: [5, 2],
    rows: [".##########.", "##yyyoyyyy##", "#.#yyoyyy#.#", "#.#yyoyyy#.#", ".##yyyyyy##.", "...#yyyy#...", "....#yy#....", "....#yy#....", "...#bbbb#...", "...######..."],
  },
  book: {
    hot: [5, 2],
    rows: [".####..####.", "#oooo##oooo#", "#olll##lllo#", "#oooo##oooo#", "#olll##lllo#", "#oooo##oooo#", "#olll##lggo#", "#oooo##oggo#", ".####gg####.", "....####...."],
  },
};

/** Stüdyodaki odaların imleçleri; listede olmayan oda bağlantı elini kullanır. */
export const ZONE_CURSORS: Record<string, CursorName> = {
  arcade: "joystick",
  gallery: "camera",
  jury: "trophy",
  archive: "book",
};

const PIXEL = 2;

/** İmleçleri bağlayan CSS kuralları. `draw`, bir şekli verilen büyütmeyle data: adresine çevirir. */
export function cursorCss(draw: (rows: string[], pixel: number) => string): string {
  const value = (name: CursorName, fallback: string) => {
    const { hot, rows } = CURSORS[name];
    const at = `${hot[0] * PIXEL} ${hot[1] * PIXEL}, ${fallback}`;
    const small = draw(rows, PIXEL);
    // İkinci satır yoğun ekranlar içindir; image-set desteklemeyen tarayıcı onu atlayıp ilkini kullanır.
    return `cursor:url(${small}) ${at};cursor:image-set(url(${small}) 1x,url(${draw(rows, PIXEL * 2)}) 2x) ${at}`;
  };
  const root = "html.pixel-cursor";
  const zones = Object.entries(ZONE_CURSORS).map(([zone, name]) => `${root} .studio a.zone[data-zone="${zone}"]{${value(name, "pointer")}}`);
  return [
    `${root}{${value("arrow", "auto")}}`,
    `${root} :is(a[href],button,summary,select,label[for],[role="button"],input:is([type="checkbox"],[type="radio"],[type="file"],[type="color"],[type="submit"])),${root} .studio a.zone{${value("hand", "pointer")}}`,
    ...zones,
    `${root} :is(button,input,select,textarea):disabled{cursor:not-allowed}`,
  ].join("\n");
}
