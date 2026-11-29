export type ShowFrame = { src: string; caption: string };

function frame(file: string, caption: string): ShowFrame {
  return { src: `/show-frames/${file}.webp`, caption };
}

const alphaShots = {
  "Начална сцена с екрани": frame("alpha-screens", "Началните екрани с кадри от участия"),
  "Първа сцена с вълка": frame("alpha-wolf", "Оранжевото око на вълка от Alpha Music"),
  "Сцена с кола": frame("alpha-road", "Пътят към концерта през очите на зрителя"),
  "Сцена с Ефенар": frame("alpha-venue", "Ефенар, пресъздаден в 3D"),
  "Втора сцена с вълка": frame("alpha-fire", "Вълкът в пламъци в края на интрото"),
};

type ShowArt = {
  headline: string;
  intro: string;
  story: ShowFrame;
  sections: Record<string, ShowFrame>;
  shots?: Record<string, Record<string, ShowFrame>>;
};

const art: Record<string, ShowArt> = {
  "project-alpha": {
    headline: "Воят преди първия тон",
    intro: "Десита излезе на сцената точно когато вълкът на екрана зави. От едно общо интро изведох четири различни визии за нея, DJ 359, DJ Headbunny и Daskata.",
    story: alphaShots["Втора сцена с вълка"],
    sections: {
      "Основна част": alphaShots["Начална сцена с екрани"],
      "Десита": frame("dessita", "Черно-белият диамантен фон на Десита"),
      "DJ 359": frame("dj359", "3D портретът на DJ 359"),
      "DJ Headbunny": frame("headbunny", "Заекът и контролерът на DJ Headbunny"),
      "Daskata": frame("daskata", "Китарата в центъра на визуализацията за Daskata"),
    },
    shots: { "Основна част": alphaShots },
  },
  "balkan-nextalgia": {
    headline: "Три поколения в Ефенар",
    intro: "MP3 плеърът на Андреа, течният метал на Биляниш и блестящият глобус на Джия се срещат в общата визия за диджей сетовете.",
    story: frame("andrea", "MP3 плеърът в Y2K визуализацията за Андреа"),
    sections: {
      "Основна визия": frame("nextalgia", "Колата пред Ефенар в Balkan Nextalgia"),
      "Андреа": frame("andrea", "MP3 плеърът и прозорците от стара операционна система"),
      "Биляниш": frame("bilyanish", "Течен метал зад надписа Bilyanish"),
      "Джия": frame("jiya", "Блестящият 3D глобус на Джия"),
    },
  },
  "stariat-krisko": {
    headline: "Четири визии за един Криско",
    intro: "Изработих подвижен модел в Blender и пресъздадох якето, ушито специално за концерта. Преди да стигне до микрофона, днешният Криско се среща с три свои образа от миналото.",
    story: frame("krisko-model", "3D моделът на Криско с концертното яке"),
    sections: {
      "Въведение": frame("screens", "Архивните екрани в началото на филма"),
      "Пътят към концерта": frame("drive", "Криско в купето на колата"),
      "Порталът в Ефенар": frame("portal", "Концертното яке пред портала в Ефенар"),
      "Тунелът": frame("tunnel", "Предмети от миналото на Криско в тунела"),
      "Трите образа": frame("memory", "Споменът под бяла светлина"),
      "Епилог": frame("backstage", "Микрофонът в последния кадър"),
    },
  },
};

export function getShowArt(slug: string) {
  return Object.hasOwn(art, slug) ? art[slug] : undefined;
}
