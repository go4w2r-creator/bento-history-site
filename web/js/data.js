// Контент и прайс Bento_history. Цены — инвариант (docs/invariants.md).
// Бисквит, крем и начинка (включая фейхоа) входят в базовую стоимость формата.

export const CATEGORY_LABELS = {
  bento_min: 'Бенто',
  bento_art: 'С рисунком',
  pp_bez_sahara: 'ПП без сахара',
  bento_xl: 'Бенто XL',
  cake_to_go: 'Cake to go',
  tiramisu: 'Тирамису',
  process: 'Процесс',
  reviews: 'Отзывы',
};

// Фильтры галереи (reviews живут в отдельной секции)
export const GALLERY_FILTERS = [
  { id: 'all', label: 'Все работы' },
  { id: 'bento_min', label: 'Бенто' },
  { id: 'bento_art', label: 'С рисунком' },
  { id: 'pp_bez_sahara', label: 'ПП' },
  { id: 'bento_xl', label: 'XL' },
  { id: 'cake_to_go', label: 'Cake to go' },
  { id: 'tiramisu', label: 'Тирамису' },
  { id: 'process', label: 'Процесс' },
];

export const MENU = [
  {
    id: 'bento_min', name: 'Бенто', meta: 'Надпись или минимализм · ~500 г', price: 1500,
    icon: 'bento-min',
    desc: 'Нежный бисквит, крем и ваша начинка. Надпись или лаконичный декор — на выбор.',
  },
  {
    id: 'bento_art', name: 'Бенто с рисунком', meta: '~500 г', price: 1700,
    icon: 'bento-art', badge: 'С рисунком',
    desc: 'Бенто с рисунком кремом — по вашему эскизу, фото или идее.',
  },
  {
    id: 'pp_bez_sahara', name: 'Бенто ПП', meta: 'Без белого сахара · ~500 г', price: 1700,
    icon: 'bento-pp', badge: 'ПП', tone: 'sage',
    desc: 'Лёгкий вариант без белого сахара — с той же заботой о вкусе и подаче.',
  },
  {
    id: 'bento_xl', name: 'Бенто XL', meta: '~1 500 г', price: 3000,
    icon: 'bento-xl', badge: 'Для компании',
    desc: 'Большой бенто для семейного праздника, офиса или встречи с друзьями.',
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
  { id: 'bento_min', name: 'Бенто', meta: 'Надпись / минимализм · ~500 г', price: 1500, icon: 'bento-min' },
  { id: 'bento_art', name: 'Бенто с рисунком', meta: 'Рисунок кремом · ~500 г', price: 1700, icon: 'bento-art' },
  { id: 'pp_bez_sahara', name: 'Бенто ПП', meta: 'Без белого сахара · ~500 г', price: 1700, icon: 'bento-pp', badge: 'ПП', tone: 'sage' },
  { id: 'bento_xl', name: 'Бенто XL', meta: 'Большой формат · ~1 500 г', price: 3000, icon: 'bento-xl', badge: 'Для компании' },
  { id: 'cake_to_go', name: 'Cake to go', meta: 'Стаканчик · 250 мл', price: 450, icon: 'cake-to-go' },
  { id: 'cake_to_go_mini', name: 'Cake to go mini', meta: '6 стаканчиков × 100 мл', price: 2000, icon: 'cake-mini', badge: '6 шт.' },
  { id: 'tiramisu', name: 'Тирамису', meta: '230 г', price: 600, icon: 'tiramisu' },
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
  { id: 'feijoa', name: 'Фейхоа', meta: 'Хит Bento_history', icon: 'feijoa', badge: 'Хит', tone: 'sage' },
];

export const STEPS = [
  { n: '01', title: 'Соберите заказ', text: 'Выберите формат, бисквит, крем, начинку и свободную дату в конструкторе.' },
  { n: '02', title: 'Получите визитку', text: 'Мы сформируем номер заказа и текст — его можно сразу отправить в MAX или Telegram.' },
  { n: '03', title: 'Подтвердите детали', text: 'Елена проверит окошко, уточнит надпись, референс и способ получения.' },
  { n: '04', title: 'Заберите сладость', text: 'Самовывоз в Чехове или доставка — договоримся при подтверждении заказа.' },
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
    q: 'Что значит «ПП без сахара»?',
    a: 'Бенто ПП готовится без белого сахара. Состав и аллергены уточняйте при подтверждении заказа — подберём вариант под ваши пожелания.',
  },
  {
    q: 'Входит ли начинка в стоимость?',
    a: 'Да, бисквит, крем и начинка — включая хит, фейхоа — уже входят в стоимость формата. Дополнительно можно добавить свечку с открыткой, стаканчик Cake to go или тирамису.',
  },
  {
    q: 'Можно ли с рисунком или надписью?',
    a: 'Конечно. Надпись можно добавить в конструкторе, а для рисунка прикрепите референс — Елена подскажет, как лучше перенести идею на торт.',
  },
  {
    q: 'Как получить заказ?',
    a: 'Самовывоз в Чехове или доставка по городу и району. Способ, время и стоимость согласуем в MAX или Telegram при подтверждении заказа.',
  },
];

export const ORDER_STATUSES = ['Новый', 'В работе', 'Передан в доставку', 'Выполнен'];
