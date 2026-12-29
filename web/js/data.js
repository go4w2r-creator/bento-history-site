// Контент и прайс Bento_history. Цены — инвариант (docs/invariants.md).
// Бисквит, крем и начинка входят в базовую стоимость формата.
import { CONFIG } from './config.js';

export const CATEGORY_LABELS = {
  bento_min: 'Бенто',
  bento_art: 'С рисунком',
  bento_xl: 'Бенто XL',
  cake_to_go: 'Cake to go',
  tiramisu: 'Тирамису',
  reviews: 'Отзывы',
};

// Фильтры галереи только по реальным категориям работ (reviews и process не показываем)
export const GALLERY_FILTERS = [
  { id: 'all', label: 'Все работы' },
  { id: 'bento_min', label: 'Бенто' },
  { id: 'bento_art', label: 'С рисунком' },
  { id: 'bento_xl', label: 'XL' },
  { id: 'cake_to_go', label: 'Cake to go' },
  { id: 'tiramisu', label: 'Тирамису' },
];

// Соответствие категории манифеста формату конструктора (кнопка «Хочу похожий»)
export const CATEGORY_TO_FORMAT = {
  bento_min: 'bento_min',
  bento_art: 'bento_art',
  bento_xl: 'bento_xl',
  cake_to_go: 'cake_to_go',
  tiramisu: 'tiramisu',
};

export const MENU = [
  {
    id: 'bento_min', name: 'Бенто', meta: 'Надпись или минимализм · ~500 г', price: 2000,
    icon: 'bento-min',
    desc: 'Нежный бисквит, крем и ваша начинка. Надпись или лаконичный декор — на выбор.',
  },
  {
    id: 'bento_art', name: 'Бенто с рисунком', meta: '~500 г', price: 2500,
    icon: 'bento-art', badge: 'С рисунком',
    desc: 'Бенто с рисунком кремом — по вашему эскизу, фото или идее.',
  },
  {
    id: 'bento_xl', name: 'Бенто XL', meta: '~1 кг', price: 3000,
    icon: 'bento-xl', badge: 'Для компании',
    desc: 'Большой бенто для семейного праздника, офиса или встречи с друзьями.',
  },
  {
    id: 'tort', name: 'Торт', meta: 'от 1 кг', price: 2500, priceSuffix: '/кг',
    icon: 'tort', badge: 'На заказ',
    desc: 'Бисквит, крем и начинка на выбор, вес от 1 кг; декор обсуждается по референсу.',
  },
  {
    id: 'cake_to_go', name: 'Cake to go', meta: 'Стаканчик 250 мл', price: 450,
    icon: 'cake-to-go',
    desc: 'Десерт в стаканчике — удобно взять с собой или добавить к заказу.',
  },
  {
    id: 'cake_to_go_mini', name: 'Cake to go mini', meta: 'Набор 6 шт. × 100 мл', price: 2000,
    icon: 'cake-mini', badge: '6 шт.',
    desc: 'Шесть маленьких десертов — для детского праздника или офиса.',
  },
  {
    id: 'tiramisu', name: 'Тирамису', meta: '230 г', price: 600,
    icon: 'tiramisu',
    desc: 'Классический тирамису в порционном формате.',
  },
];

export const EXTRAS = [
  { id: 'candle_card', name: 'Свечка + открытка', meta: 'Праздничное настроение в комплекте', price: 150, icon: 'candle' },
  { id: 'extra_cake_to_go', name: 'Стаканчик Cake to go', meta: 'Дополнительный · 250 мл', price: 450, icon: 'cake-to-go' },
  { id: 'extra_tiramisu', name: 'Тирамису к заказу', meta: 'Порция 230 г', price: 600, icon: 'tiramisu' },
];

// Форматы конструктора (id совпадают с MENU)
export const FORMATS = [
  { id: 'bento_min', name: 'Бенто', meta: 'Надпись / минимализм · ~500 г', price: 2000, icon: 'bento-min' },
  { id: 'bento_art', name: 'Бенто с рисунком', meta: 'Рисунок кремом · ~500 г', price: 2500, icon: 'bento-art' },
  { id: 'bento_xl', name: 'Бенто XL', meta: 'Большой формат · ~1 кг', price: 3000, icon: 'bento-xl', badge: 'Для компании' },
  { id: 'tort', name: 'Торт', meta: 'от 1 кг', price: 2500, priceSuffix: '/кг', icon: 'tort', badge: 'На заказ' },
  { id: 'cake_to_go', name: 'Cake to go', meta: 'Стаканчик · 250 мл', price: 450, icon: 'cake-to-go' },
  { id: 'cake_to_go_mini', name: 'Cake to go mini', meta: '6 стаканчиков × 100 мл', price: 2000, icon: 'cake-mini', badge: '6 шт.' },
  { id: 'tiramisu', name: 'Тирамису', meta: '230 г', price: 600, icon: 'tiramisu' },
];

// Компактный выбор веса только для формата «Торт» (база 2 500 ₽/кг)
export const TORT_WEIGHTS = [
  { id: '1', label: '1 кг', price: 2500, note: 'от 2 500 ₽' },
  { id: '1.5', label: '1,5 кг', price: 3750, note: 'от 3 750 ₽' },
  { id: '2', label: '2 кг', price: 5000, note: 'от 5 000 ₽' },
  { id: 'other', label: 'Другой вес', price: 2500, suffix: '/кг', note: 'от 2 500 ₽/кг · уточнить в чате' },
];

export const SPONGES = [
  { id: 'vanilla', name: 'Ваниль', meta: 'Классический нежный бисквит', icon: 'vanilla' },
  { id: 'chocolate', name: 'Шоколад', meta: 'Насыщенный вкус какао', icon: 'chocolate' },
  { id: 'lemon', name: 'Лимон', meta: 'Светлая цитрусовая нотка', icon: 'lemon' },
];

export const CREAMS = [
  { id: 'cream_cheese', name: 'Крем-чиз', meta: 'Бархатистый и сливочный', icon: 'cream-cheese' },
  { id: 'chocolate', name: 'Шоколадный', meta: 'Глубокий вкус какао', icon: 'cream-chocolate' },
];

export const FILLINGS = [
  { id: 'cherry', name: 'Вишня', meta: 'Сочная ягода', icon: 'cherry' },
  { id: 'strawberry', name: 'Клубника', meta: 'Свежая и сладкая', icon: 'strawberry' },
  { id: 'banana', name: 'Банан', meta: 'Мягкий и нежный', icon: 'banana' },
  { id: 'salted_caramel', name: 'Солёная карамель', meta: 'Сладко-солёный баланс', icon: 'caramel' },
  { id: 'peanut', name: 'Арахис', meta: 'Хрустящая нотка', icon: 'peanut' },
  { id: 'feijoa', name: 'Фейхоа', meta: 'На любителя', icon: 'feijoa' },
];

// 4 готовых вкуса в 1 клик (структура под будущую админку; cutImage — фото разреза, пока null)
export const READY_FLAVORS = [
  {
    id: 'caramel_almond',
    name: 'Карамель-миндаль',
    composition: 'Ванильный бисквит, кремчиз, карамель, обжаренный миндаль',
    sponge: 'vanilla',
    cream: 'cream_cheese',
    filling: 'salted_caramel',
    topping: 'обжаренный миндаль',
    icon: 'caramel',
    cutImage: null,
  },
  {
    id: 'cherry',
    name: 'Вишня',
    composition: 'Ванильный бисквит, кремчиз, вишнёвое конфи',
    sponge: 'vanilla',
    cream: 'cream_cheese',
    filling: 'cherry',
    topping: '',
    icon: 'cherry',
    cutImage: null,
  },
  {
    id: 'chocolate_cherry',
    name: 'Шоколадная вишня',
    composition: 'Шоколадный бисквит, шоколадный крем, вишнёвое конфи',
    sponge: 'chocolate',
    cream: 'chocolate',
    filling: 'cherry',
    topping: '',
    icon: 'cherry',
    cutImage: null,
  },
  {
    id: 'snickers',
    name: 'Сникерс',
    composition: 'Шоколадный бисквит, кремчиз, карамель, жареный арахис',
    sponge: 'chocolate',
    cream: 'cream_cheese',
    filling: 'peanut',
    topping: 'карамель, жареный арахис',
    icon: 'peanut',
    cutImage: null,
  },
];

export const STEPS = [
  { n: '01', title: 'Соберите заказ', text: 'Выберите формат, бисквит, крем, начинку и свободную дату в конструкторе.' },
  { n: '02', title: 'Получите визитку', text: 'Мы сформируем номер заказа и текст — его можно сразу отправить в MAX или Telegram.' },
  { n: '03', title: 'Подтвердите детали', text: 'Елена проверит окошко, уточнит надпись, референс и способ получения.' },
  { n: '04', title: 'Заберите сладость', text: `Самовывоз: ${CONFIG.pickupAddress}. ${CONFIG.pickupConfirmNote}. Доставка по Чехову и району — стоимость уточним при подтверждении.` },
];

export const FAQ = [
  {
    q: 'Как сделать заказ?',
    a: 'Соберите торт в конструкторе, получите визитку заказа и отправьте её Елене в MAX или Telegram. Она свяжется с вами, подтвердит дату и детали.',
  },
  {
    q: 'Какие даты свободны?',
    a: 'Свободные окошки видны в календаре конструктора. Если нужной даты нет или она отмечена как занятая — напишите в MAX или Telegram, подскажем ближайший вариант.',
  },
  {
    q: 'Входит ли начинка в стоимость?',
    a: 'Да, бисквит, крем и начинка уже входят в стоимость формата. Дополнительно можно добавить свечку с открыткой, стаканчик Cake to go или тирамису.',
  },
  {
    q: 'Можно ли с рисунком или надписью?',
    a: 'Конечно. Надпись можно добавить в конструкторе, а для рисунка прикрепите референс — Елена подскажет, как лучше перенести идею на торт.',
  },
  {
    q: 'Где самовывоз и как работает доставка?',
    a: `Самовывоз: ${CONFIG.pickupAddress}. ${CONFIG.pickupConfirmNote} — не приезжайте без подтверждения. Доставка по Чехову и району: стоимость и время уточняются при подтверждении заказа.`,
  },
  {
    q: 'За сколько лучше заказывать? Можно ли на завтра?',
    a: 'Лучше заказывать заранее — свободные даты видны в календаре. Срочный заказ на завтра тоже возможен: все вкусы и форматы остаются доступными, наличие и детали Елена подтвердит в чате.',
  },
  {
    q: 'Как хранить бенто-торт и сколько он годится?',
    a: 'Храните бенто-торт в холодильнике при +2…+6 °C, плотно закрытым; обычно до 2 суток. Точный срок годности с учётом начинки и даты изготовления Елена подтвердит при заказе. Перед подачей дайте торту постоять при комнатной температуре 20–30 минут.',
  },
  {
    q: 'Из чего состав и есть ли аллергены?',
    a: 'В бисквите, креме и начинках могут быть молочные продукты, яйца и пшеничная мука (глютен). В начинках и готовых вкусах «Карамель-миндаль» и «Сникерс» — орехи: миндаль и арахис. При аллергии уточните состав конкретного вкуса с Еленой до заказа.',
  },
];

export const ORDER_STATUSES = ['Новый', 'В работе', 'Передан в доставку', 'Выполнен'];

// Идеи для надписи на торте (шаг 5 конструктора): 5 категорий × 6 коротких фраз (≤35 символов)
export const INSCRIPTION_IDEAS = [
  {
    id: 'for_him', label: 'Мужу / Парню',
    items: ['Ты мой любимый человек', 'Спасибо, что ты рядом', 'Мой человек, моя опора', 'Люблю тебя. Очень', 'Ты — моё лучшее решение', 'С тобой вкуснее жить'],
  },
  {
    id: 'friend_humor', label: 'Подруге с юмором',
    items: ['Сплетни потом, торт сейчас', 'Меньше слов — больше крема', 'Ты прекрасна. Почти всегда', 'Сладость за твой характер', 'Держи торт, не болей', 'Подруга, ты — огонь'],
  },
  {
    id: 'mom', label: 'Маме',
    items: ['Мамочка, ты лучше всех', 'Спасибо за всё, родная', 'Люблю больше всех на свете', 'Мама — сердце дома', 'Ты моя гордость и опора', 'Обнимаю крепко-крепко'],
  },
  {
    id: 'birthday', label: 'На ДР',
    items: ['С днём рождения!', 'Пусть всё получится!', 'Ещё один год — ты супер', 'Сияй этот год ярче', 'Мечты сбываются сегодня', 'Расти, сияй, радуйся'],
  },
  {
    id: 'minimal', label: 'Минимализм',
    items: ['Люблю', 'Для тебя', 'С теплом', 'Только ты', 'Будь счастлив', 'Просто так'],
  },
];

// Палитра крема и надписи для live-превью и PNG-визитки (пастель в стиле сайта)
export const CREAM_COLORS = [
  { id: 'milk', name: 'Молочный', hex: '#F5EBDD' },
  { id: 'pink', name: 'Пудрово-розовый', hex: '#F0CEC8' },
  { id: 'sage', name: 'Фисташковый', hex: '#C9D6BC' },
  { id: 'sky', name: 'Небесный', hex: '#C8DCE8' },
  { id: 'lavender', name: 'Лавандовый', hex: '#D6CDE4' },
  { id: 'chocolate', name: 'Шоколадный', hex: '#7B5442' },
];

export const INSCRIPTION_COLORS = [
  { id: 'graphite', name: 'Графит', hex: '#2B2623' },
  { id: 'bordeaux', name: 'Бордо', hex: '#8E3B46' },
  { id: 'caramel', name: 'Карамель', hex: '#B5714E' },
  { id: 'white', name: 'Белый', hex: '#FFF9F0' },
];

// Получение и окна времени (задел под Яндекс Доставку / API)
export const DELIVERY_MODES = [
  { id: 'pickup', name: `Самовывоз (${CONFIG.pickupAddressShort})`, meta: 'Подъезд и готовность подтвердим в чате' },
  { id: 'delivery', name: 'Доставка по Чехову и району', meta: 'Стоимость уточним при подтверждении' },
];

export const TIME_SLOTS = [
  { id: '10-13', name: '10:00–13:00' },
  { id: '13-16', name: '13:00–16:00' },
  { id: '16-19', name: '16:00–19:00' },
  { id: '19-21', name: '19:00–21:00' },
  { id: 'chat', name: 'Уточнить в чате' },
];

export const CERT_AMOUNTS = [2000, 3000, 4000];
