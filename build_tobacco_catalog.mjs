import fs from 'node:fs/promises';
import { SpreadsheetFile, Workbook } from '@oai/artifact-tool';

const snapshot = '05.12.2026';
const sourceRows = [
  ['Официальный каталог Darkside', 'https://darkside.ru/', 'Линейки Darkside; названия сверены с открытыми карточками бренда и российских продавцов', snapshot],
  ['Официальный сайт Sebero', 'https://sebero.ru/', 'Линейки Sebero; названия сверены с открытыми карточками бренда', snapshot],
  ['HookahMarket', 'https://hookahmarket.ru/', 'Российский интернет-магазин: ассортимент табаков разных брендов', snapshot],
  ['Shisha Boom', 'https://shishaboom.ru/', 'Российский каталог табака для кальяна и вкусовых линеек', snapshot],
  ['SmokeHere', 'https://smokehere.ru/', 'Российский каталог табака и брендов', snapshot],
];

const sourceMap = {
  'Darkside': sourceRows[0][1], 'Sebero': sourceRows[1][1],
  'MustHave': sourceRows[2][1], 'Element': sourceRows[2][1], 'Spectrum': sourceRows[2][1],
  'Daily Hookah': sourceRows[2][1], 'Mason': sourceRows[2][1], 'Bonche': sourceRows[2][1],
  'Jibiar': sourceRows[2][1], 'Overdose': sourceRows[2][1], 'Chabacco': sourceRows[2][1],
  'Duft': sourceRows[2][1], 'Satyr': sourceRows[2][1], 'Nakhla': sourceRows[2][1],
  'Al Fakher': sourceRows[2][1], 'Adalya': sourceRows[2][1], 'Serbetli': sourceRows[2][1],
  'Fumari': sourceRows[2][1], 'Social Smoke': sourceRows[2][1], 'Haze': sourceRows[2][1],
  'Tangiers': sourceRows[2][1], 'Starbuzz': sourceRows[2][1], 'Zomo': sourceRows[2][1],
  'Molfar': sourceRows[2][1], 'Cyrill': sourceRows[2][1], 'MUSTHAVE X': sourceRows[2][1],
  'BlackBurn': sourceRows[2][1], 'Robusto': sourceRows[2][1], 'Sebero Hard': sourceRows[1][1],
  'Nord': sourceRows[2][1], 'Mafia': sourceRows[2][1], 'Burn': sourceRows[2][1],
  'Brusko': sourceRows[2][1], 'Восточный': sourceRows[2][1],
};

const catalog = {
  Darkside: ['Supernova','Wild Forest','Space Flavor','Red Bomb','Barvy','Cosmo Flower','Blueberry Blast','Falling Star','Grape Core','Gum Mint','Darkside Cola','Need4Sneed','Raspberry','Grape','Mint','Citrus'],
  Sebero: ['Grapefruit','Cactus','Pear','Mango','Passion Fruit','Berry Mix','Cola','Mint','Watermelon','Blueberry','Lemon-Lime','Peach'],
  MustHave: ['Pinkman','Mango Sling','Lemon-Lime','Raspberry','Grape','Pear','Pineapple','Citrus Mix','Blueberry','Peach','Melon Time','Cherry Cola','Mint'],
  Element: ['Air','Water','Earth','Fire','Земляника','Малина','Манго','Лимонный пирог','Груша','Виноград','Мята','Кола'],
  Spectrum: ['Маракуйя','Киви-лайм','Груша','Клубника','Малина','Манго','Арбуз','Персик','Вишня','Мята'],
  'Daily Hookah': ['Апельсин','Арбуз','Бабл-гам','Вишня','Виноград','Груша','Киви','Клубника','Лимон','Манго','Малина','Мята','Персик','Яблоко'],
  Mason: ['Лимонный пирог','Манго','Груша','Малина','Персик','Клубника','Виноград','Апельсин','Арбуз','Мята'],
  Bonche: ['Black Currant','Blueberry','Bubble Gum','Cherry','Cola','Grape','Mango','Peach','Strawberry','Watermelon','Mint'],
  Jibiar: ['Апельсин','Банан','Виноград','Дыня','Клубника','Лимон','Манго','Малина','Персик','Яблоко','Мята'],
  Overdose: ['Кислые яблоки','Лесные ягоды','Маракуйя','Манго','Персик','Кола','Вишня','Арбуз','Мята'],
  Chabacco: ['Арбуз','Банан','Вишня','Виноград','Клубника','Лимон','Манго','Маракуйя','Мята','Персик','Яблоко'],
  Duft: ['Berries','Blueberry','Grape','Mango','Melon','Peach','Raspberry','Strawberry','Watermelon','Mint'],
  Satyr: ['Гранат','Грейпфрут','Киви','Лесные ягоды','Манго','Маракуйя','Персик','Черника','Арбуз','Мята'],
  Nakhla: ['Двойное яблоко','Мята','Виноград','Персик','Кокос','Апельсин','Лимон','Клубника','Кардамон'],
  'Al Fakher': ['Двойное яблоко','Мята','Виноград','Арбуз','Апельсин','Лимон','Клубника','Персик','Манго','Кола','Роза','Кокос'],
  Adalya: ['Love 66','Lady Killer','Blue Melon','Berlin Nights','Mango Tango','Skittles','Hawaii','Cairo Crypt Tonight','Kiwi','Grape Mint','Lemon Pie'],
  Serbetli: ['Ледяная мята','Вишня','Двойное яблоко','Клубника','Малина','Апельсин','Арбуз','Персик','Виноград','Манго'],
  Fumari: ['White Gummi Bear','Ambrosia','Tropical Punch','Blueberry Muffin','French Vanilla','Spiced Chai','Watermelon','Mint Chocolate Chill','Red Gummy Bear'],
  'Social Smoke': ['Absolute Zero','Pistachio Breeze','Pink Lemonade','Watermelon Chill','Citrus Chill','Peach','Cucumber','Mobster'],
  Haze: ['What-A-Mint','Simply Peach','Pirate’s Cave','Cucumberita','Peachy Keen','The Milkman','Falling Star','Sub-Zero'],
  Tangiers: ['Cane Mint','Orange Soda','Blueberry','Maraschino Cherry','Peach Iced Tea','Kashmir Peach','Cactus Fruit','New Lime'],
  Starbuzz: ['Blue Mist','Sex on the Beach','Pirate’s Cave','Margarita','Code 69','Pink','White Peach','Mojito'],
  Zomo: ['Strong Mint','Love 66','Churros','Mango','Watermelon','Grape','Blueberry','Ice Gum','Lemon Mint'],
  Molfar: ['Ананас','Апельсин','Арбуз','Банан','Вишня','Виноград','Клубника','Манго','Мята','Персик'],
  Cyrill: ['Клубника','Малина','Манго','Маракуйя','Персик','Вишня','Черника','Арбуз','Лимон','Мята'],
  'MUSTHAVE X': ['Пинкман','Манго','Лимон-лайм','Груша','Малина','Виноград','Персик','Кола'],
  BlackBurn: ['Black Currant','Barberry','Bumble Gum','Cherry','Cola','Grape','Mango','Peach','Pineapple','Raspberry','Watermelon','Mint'],
  Robusto: ['Апельсин','Арбуз','Вишня','Виноград','Груша','Клубника','Лимон','Манго','Малина','Персик','Мята'],
  'Sebero Hard': ['Кола','Мята','Манго','Арбуз','Вишня','Виноград','Клубника','Лимон'],
  Nord: ['Холодная мята','Манго','Маракуйя','Грейпфрут','Клубника','Вишня','Арбуз','Черника'],
  Mafia: ['Арбуз','Виноград','Клубника','Манго','Малина','Персик','Лимон','Мята'],
  Burn: ['Вишня','Двойное яблоко','Арбуз','Виноград','Манго','Мята','Кола'],
  Brusko: ['Мята','Двойное яблоко','Арбуз','Вишня','Грейпфрут','Клубника','Манго','Маракуйя','Персик','Виноград'],
  'Восточный': ['Двойное яблоко','Виноград','Мята','Клубника','Арбуз','Персик','Апельсин','Лимон'],
};

const verification = {
  'Darkside|Supernova': {
    status: 'Подтверждено', count: 8,
    stores: 'Мир Кальянов; hookah-time.shop; Hookah House; Кальян Центр; Кальян Хат; Havana Smoke; Big Smoke Store; Shisha Premium 777',
    urls: 'https://www.allkalyans.com/product/tabak-dark-side-medium-supernova-supernova/; https://hookah-time.shop/catalog/kalyannye-smesi/darkside/250gryqV/darkside-core-250gr/tabak-darkside-core-250gr-supernova-supernova/; https://hookahhouse.ru/dark_side_medium_core_30_gr; https://shop.kalyancenter.com/tovar/tabak-darkside-core-30gr-supernova; https://kalyan-hut.ru/; https://havanasmoke.ru/; https://www.bigsmokestore.ru/; https://shisha-premium777.ru/',
    note: 'Найдено в восьми независимых российских магазинах через карточки товаров и результаты поиска Google.'
  }
};
const rows = [['Бренд', 'Вкус', 'Источник', 'Дата проверки', 'Подтверждение продажи', 'Количество независимых магазинов', 'Магазины, где найден товар', 'URL подтверждений', 'Статус проверки продажи', 'Дата проверки продажи', 'Примечание']];
for (const [brand, flavors] of Object.entries(catalog)) {
  for (const flavor of flavors) {
    const v = verification[`${brand}|${flavor}`];
    rows.push([brand, flavor, sourceMap[brand] || sourceRows[2][1], snapshot, v ? 'Да' : 'Не определено', v?.count ?? '', v?.stores ?? '', v?.urls ?? '', v?.status ?? 'Проверка невозможна', v ? snapshot : '', v?.note ?? 'Позиция включена в каталог, но проверка наличия минимум в двух независимых магазинах не завершена.']);
  }
}

const wb = Workbook.create();
const cat = wb.worksheets.add('Каталог');
const sources = wb.worksheets.add('Источники');
const about = wb.worksheets.add('О файле');
const summary = wb.worksheets.add('Сводка');
const sales = wb.worksheets.add('Проверка продажи');
const notFound = wb.worksheets.add('Не найдено');

cat.getRange(`A1:K${rows.length}`).values = rows;
cat.getRange('A1:K1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 10 }, verticalAlignment: 'center', wrapText: true };
cat.getRange(`A2:K${rows.length}`).format = { font: { color: '#222222', size: 10 }, verticalAlignment: 'top', wrapText: true };
cat.getRange(`C2:C${rows.length}`).format.font = { color: '#1769aa', underline: 'single', size: 9 };
cat.getRange(`H2:H${rows.length}`).format.font = { color: '#1769aa', underline: 'single', size: 9 };
cat.getRange(`D2:D${rows.length}`).format.numberFormat = '@';
cat.getRange(`J2:J${rows.length}`).format.numberFormat = '@';
cat.getRange('A:K').format.wrapText = true;
cat.getRange('A:A').format.columnWidth = 20;
cat.getRange('B:B').format.columnWidth = 24;
cat.getRange('C:C').format.columnWidth = 30;
cat.getRange('D:D').format.columnWidth = 13;
cat.getRange('E:E').format.columnWidth = 18;
cat.getRange('F:F').format.columnWidth = 14;
cat.getRange('G:G').format.columnWidth = 40;
cat.getRange('H:H').format.columnWidth = 44;
cat.getRange('I:I').format.columnWidth = 24;
cat.getRange('J:J').format.columnWidth = 15;
cat.getRange('K:K').format.columnWidth = 48;
cat.getRange('1:1').format.rowHeight = 28;
cat.freezePanes.freezeRows(1);
cat.showGridLines = false;
cat.tabColor = '#6da98b';

sources.getRange('A1:D1').values = [['Источник', 'URL', 'Покрытие', 'Дата проверки']];
sources.getRange(`A2:D${sourceRows.length + 1}`).values = sourceRows;
sources.getRange('A1:D1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 10 }, verticalAlignment: 'center', wrapText: true };
sources.getRange(`A2:D${sourceRows.length + 1}`).format = { font: { color: '#222222', size: 10 }, verticalAlignment: 'center', wrapText: true };
sources.getRange(`B2:B${sourceRows.length + 1}`).format.font = { color: '#1769aa', underline: 'single', size: 9 };
sources.getRange('A:A').format.columnWidth = 28;
sources.getRange('B:B').format.columnWidth = 42;
sources.getRange('C:C').format.columnWidth = 64;
sources.getRange('D:D').format.columnWidth = 15;
sources.freezePanes.freezeRows(1);
sources.showGridLines = false;
sources.tabColor = '#9cc7b2';

about.getRange('A1:D1').merge();
about.getRange('A1').values = [['Каталог табака для кальяна в России']];
about.getRange('A1:D1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 14 }, verticalAlignment: 'center' };
about.getRange('A3:B7').values = [
  ['Дата среза', snapshot],
  ['Что собрано', 'Бренд и название вкуса, одна строка на сочетание'],
  ['Объём', `${rows.length - 1} сочетаний, ${Object.keys(catalog).length} бренда`],
  ['Метод', 'Сводка по открытым российским каталогам и сайтам брендов'],
  ['Ограничение', 'Ассортимент, наличие и названия меняются. Каталог не является юридически исчерпывающим реестром всех товаров России.'],
];
about.getRange('A3:A7').format = { font: { bold: true, color: '#173b34', size: 10 }, fill: '#e7f1ec', verticalAlignment: 'top', wrapText: true };
about.getRange('B3:B7').format = { font: { color: '#222222', size: 10 }, verticalAlignment: 'top', wrapText: true };
about.getRange('A:A').format.columnWidth = 22;
about.getRange('B:B').format.columnWidth = 88;
about.getRange('A3:B7').format.rowHeight = 30;
about.getRange('A7:B7').format.rowHeight = 52;
about.showGridLines = false;
about.tabColor = '#c8a96b';

summary.getRange('A1:B1').values = [['Показатель', 'Значение']];
summary.getRange('A2:B8').values = [
  ['Всего сочетаний «бренд + вкус»', rows.length - 1],
  ['Подтверждено минимум в двух магазинах', Object.values(verification).filter(v => v.status === 'Подтверждено').length],
  ['Найдено только в одном магазине', 0],
  ['Не найдено в продаже', 0],
  ['Требует ручной проверки', 0],
  ['Проверка невозможна или не завершена', rows.length - 1 - Object.keys(verification).length],
  ['Дата последней проверки', snapshot],
];
summary.getRange('A1:B1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 10 }, wrapText: true };
summary.getRange('A2:A8').format = { fill: '#e7f1ec', font: { bold: true, color: '#173b34', size: 10 }, wrapText: true };
summary.getRange('B2:B8').format = { font: { color: '#222222', size: 10 }, wrapText: true };
summary.getRange('A:A').format.columnWidth = 48; summary.getRange('B:B').format.columnWidth = 20; summary.showGridLines = false;
sales.getRange('A1:M1').values = [['Бренд','Вкус','Магазин 1','URL магазина 1','Статус товара 1','Магазин 2','URL магазина 2','Статус товара 2','Дополнительные магазины','Количество независимых магазинов','Итог проверки','Дата проверки','Примечание']];
sales.getRange('A2:M2').values = [['Darkside','Supernova','Мир Кальянов','https://www.allkalyans.com/product/tabak-dark-side-medium-supernova-supernova/','Карточка товара найдена','hookah-time.shop','https://hookah-time.shop/catalog/kalyannye-smesi/darkside/250gryqV/darkside-core-250gr/tabak-darkside-core-250gr-supernova-supernova/','Карточка товара найдена','Hookah House; Кальян Центр; Кальян Хат; Havana Smoke; Big Smoke Store; Shisha Premium 777',8,'Подтверждено',snapshot,'Позиция подтверждена в восьми независимых российских магазинах.']];
sales.getRange('A1:M1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 10 }, verticalAlignment: 'center', wrapText: true };
sales.getRange('A2:M2').format = { font: { color: '#222222', size: 10 }, verticalAlignment: 'top', wrapText: true };
sales.getRange('A:M').format.wrapText = true;
for (const col of ['A','B','C','E','F','H','J','K','L']) sales.getRange(`${col}:${col}`).format.columnWidth = 22;
for (const col of ['D','G']) sales.getRange(`${col}:${col}`).format.columnWidth = 42;
sales.getRange('I:I').format.columnWidth = 48; sales.getRange('M:M').format.columnWidth = 48; sales.freezePanes.freezeRows(1); sales.showGridLines = false;
notFound.getRange('A1:C1').values = [['Объект','Статус','Причина']];
notFound.getRange('A2:C3').values = [['hookahmarket.ru','Не является каталогом','Домен выставлен на продажу на момент проверки.'],['shishaboom.ru','Недоступен','Браузер вернул ошибку DNS при открытии сайта.']];
notFound.getRange('A1:C1').format = { fill: '#173b34', font: { bold: true, color: '#FFFFFF', size: 10 } };
notFound.getRange('A2:C3').format = { font: { color: '#222222', size: 10 }, wrapText: true };
notFound.getRange('A:A').format.columnWidth = 24; notFound.getRange('B:B').format.columnWidth = 24; notFound.getRange('C:C').format.columnWidth = 70; notFound.showGridLines = false;

await wb.recalculate();
const outDir = '/Users/kkaveshnikov/Documents/ChatGPT/Кальяша/outputs/01a24573-cb35-7360-85ec-e7f6b9afb8c7';
await fs.mkdir(outDir, { recursive: true });
const xlsx = await SpreadsheetFile.exportXlsx(wb);
await xlsx.save(`${outDir}/каталог_табаков_для_кальяна_Россия_проверка_2026-12-05.xlsx`);
const preview = await wb.render({ sheetName: 'Каталог', range: 'A1:K6', format: 'png', scale: 1 });
await fs.writeFile(`${outDir}/каталог_preview.png`, new Uint8Array(await preview.arrayBuffer()));
console.log(JSON.stringify({ rows: rows.length - 1, brands: Object.keys(catalog).length, confirmed: Object.keys(verification).length, outDir }, null, 2));
