// Page texts are plain text with a tiny markup, so an editor can never inject HTML:
//   "## Heading" ("# Title" for a section title on the home page), "- list item" and blank-line separated paragraphs.
// "{{key}}" is replaced with a site setting; a line whose value is empty is dropped.

export const editablePages = {
  privacy: { title: "Политика конфиденциальности", path: "/privacy" },
  terms: { title: "Условия бронирования", path: "/terms" },
  faq: { title: "Вопросы и ответы", path: "/faq" },
  homeSteps: { title: "Главная: как это работает", path: "/" },
  homeWhy: { title: "Главная: почему мы", path: "/" },
  homeHelp: { title: "Главная: не нашли тур", path: "/" },
  privacyEn: { title: "Privacy policy (English)", path: "/privacy" },
  termsEn: { title: "Booking terms (English)", path: "/terms" },
  faqEn: { title: "FAQ (English)", path: "/faq" },
  homeStepsEn: { title: "Home: how it works (English)", path: "/" },
  homeWhyEn: { title: "Home: why us (English)", path: "/" },
  homeHelpEn: { title: "Home: can't find a tour (English)", path: "/" },
  confirmation: { title: "Сообщение клиенту: подтверждение заявки", path: "/admin/bookings" },
  contract: { title: "Договор для печати (образец)", path: "/admin/bookings" },
} as const;

// These texts are used inside the admin only, there is no public page to open.
export const internalPages: readonly PageSlug[] = ["confirmation", "contract"];

export const bookingPlaceholderKeys = [
  "clientName", "contact", "bookingId", "tourTitle", "departureDate", "days", "people", "guide", "base", "guideCost", "total",
  "includes", "excludes", "bring", "meetingPoint", "cancellation", "today",
] as const;

export type PageSlug = keyof typeof editablePages;

// The slug that holds the English text of a page; English visitors see it instead of the Russian one.
export function localizedSlug(slug: PageSlug, locale: "ru" | "en"): PageSlug {
  const english = `${slug}En`;
  return locale === "en" && Object.hasOwn(editablePages, english) ? (english as PageSlug) : slug;
}

export function isPageSlug(value: unknown): value is PageSlug {
  return typeof value === "string" && Object.hasOwn(editablePages, value);
}

export const pageBodyLimit = 20000;

export const placeholderKeys = [
  "name", "legalName", "orgRole", "taxId", "registration", "address", "licenseNumber", "insurance", "email", "phone",
] as const;

export type PageBlock =
  | { type: "heading"; text: string; level: 1 | 2 }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

// A heading whose whole section ended up empty is dropped too.
function dropEmptySections(lines: string[]) {
  return lines.filter((line, index) => {
    if (!line.startsWith("## ")) return true;
    const next = lines.slice(index + 1).find((item) => item.trim());
    return next !== undefined && !next.startsWith("## ");
  });
}

export function fillPlaceholders(body: string, values: Partial<Record<string, string>>) {
  const lines = body.split("\n").flatMap((line) => {
    let empty = false;
    const filled = line.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
      const raw = values[key] ?? "";
      if (!raw.trim()) {
        empty = true;
        return "";
      }
      return raw.replace(/^[ \t]+/, "").trimEnd();
    });
    return empty ? [] : [filled];
  });
  return dropEmptySections(lines).join("\n");
}

export function parseBlocks(body: string): PageBlock[] {
  const blocks: PageBlock[] = [];
  for (const chunk of body.replace(/\r\n?/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((line) => line.trimEnd()).filter((line) => line.trim());
    if (!lines.length) continue;
    let paragraph: string[] = [];
    let list: string[] = [];
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join("\n") });
      if (list.length) blocks.push({ type: "list", items: list });
      paragraph = [];
      list = [];
    };
    for (const line of lines) {
      if (line.startsWith("## ") || line.startsWith("# ")) {
        flush();
        const level = line.startsWith("## ") ? 2 : 1;
        blocks.push({ type: "heading", text: line.slice(level + 1).trim(), level });
      } else if (line.startsWith("- ")) {
        if (paragraph.length) flush();
        list.push(line.slice(2).trim());
      } else {
        if (list.length) flush();
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
}

export const defaultPages: Record<PageSlug, string> = {
  privacy: `Эта страница объясняет, какие данные сайт «{{name}}» получает от вас и что с ними происходит.

## Кто обрабатывает данные
Организация: {{legalName}}
ИНН: {{taxId}}
Адрес: {{address}}
Электронная почта: {{email}}
Телефон: {{phone}}

## Какие данные мы получаем
- Заявка на тур: имя, телефон или электронная почта, выбранный тур, дата, число участников и вариант поездки.
- Отзыв: имя, оценка, текст отзыва и, если вы указали, номер заявки.
- Избранные туры хранятся только в вашем браузере. На наш сервер они не отправляются.

Сайт считает посещения без cookie и без сохранения IP-адреса: запоминается только страница, дата и источник перехода (например, название сайта или мессенджера), чтобы понимать, откуда приходят гости. Если в браузере включён запрет отслеживания (Do Not Track), посещения не считаются. Рекламных счётчиков нет. Файлы cookie нужны только организатору для входа в панель управления, посетителям они не выдаются.

## Зачем нужны данные
- Контакт из заявки нужен, чтобы организатор подтвердил дату и места и связался с вами по поездке.
- Отзыв после проверки организатором публикуется на странице тура. Публикуются имя, оценка, текст и дата. Номер заявки не показывается.

## Кому передаются данные
Данные заявки видит организатор тура. Чтобы быстро узнать о новой заявке, организатор может получать уведомление в Telegram: в нём указаны данные заявки. Серверы Telegram находятся за пределами Кыргызстана. Мы не продаём данные и не передаём их рекламным сервисам.

## Как долго мы храним данные
Данные заявки хранятся, пока нужны для организации поездки и связи с вами. Отзывы остаются на сайте, пока организатор их не удалит.

## Ваши права
Вы можете попросить показать, исправить или удалить ваши данные, в том числе заявку и отзыв, а также отозвать согласие на обработку. Для этого напишите организатору и назовите номер заявки или имя из отзыва.`,

  terms: `## Заявка и подтверждение
Заявка на сайте не является окончательной бронью. Организатор проверяет дату и наличие мест и связывается с вами по оставленному контакту. Поездка считается согласованной после его подтверждения.

## Кто оказывает услуги
Организация: {{legalName}}
Статус: {{orgRole}}
Номер в реестре или лицензии: {{licenseNumber}}
ИНН: {{taxId}}
Регистрация: {{registration}}

## Стоимость
Итоговая сумма считается на сайте: цена за человека умножается на число участников, к ней добавляется стоимость гида, если вы его выбрали. Что входит в цену и что нет, указано на странице тура. Если стоимость изменилась до отправки заявки, сайт покажет новый расчёт.

## Оплата
Оплата на сайте не принимается. Порядок и способ оплаты вы согласуете с организатором при подтверждении поездки.

## Страхование
{{insurance}}

## Изменение и отмена
Чтобы изменить или отменить заявку, свяжитесь с организатором и назовите её номер. Условия отмены и возврата для конкретной поездки указаны на странице тура во вкладке «Важно знать», если организатор их добавил. Если там их нет, уточните условия до оплаты.

## Ответственность участника
Перед поездкой проверьте требования к возрасту, сложности и снаряжению на странице тура. Сообщайте организатору об ограничениях по здоровью, которые могут повлиять на маршрут.`,

  faq: `## Как оформить заявку на тур?
Выберите тур в каталоге и нажмите «Оформить тур». Укажите дату выезда, вариант поездки и число участников, затем оставьте имя и телефон или электронную почту. Стоимость для вашей группы видна до отправки заявки.

## Заявка уже означает бронь?
Нет. Организатор проверяет дату и наличие мест и связывается с вами по оставленным контактам. Поездка считается согласованной после ответа организатора.

## Как считается стоимость?
Цена за человека умножается на число участников. Если вы выбираете гида, к сумме добавляется доплата за гида на всю группу. Итоговая сумма показывается в сводке справа от формы.

## Можно ли поехать с гидом?
Если у выбранного варианта есть гид, при оформлении появится отметка с его стоимостью. Если такой отметки нет, этот вариант тура проходит без гида.

## Почему у тура нет доступных дат?
Выезды проходят по графику, который задаёт организатор. Когда ближайших дат нет, оформить тур нельзя. Напишите организатору, возможно, он подскажет другой тур или откроет новые даты.

## Как изменить или отменить заявку?
Свяжитесь с организатором и назовите номер заявки, он показывается после отправки. Условия отмены для тура указаны на его странице во вкладке «Важно знать», если организатор их добавил.

## Как сохранить понравившиеся туры?
Нажмите на сердечко на карточке тура. Все отмеченные туры собраны на странице «Избранное».`,

  homeSteps: `# Как это работает
## 1. Выберите тур
Сравните маршруты в каталоге: у каждого есть программа, длительность и список того, что входит в цену.
## 2. Оставьте заявку
Укажите дату, число участников и контакт. Стоимость для вашей группы видна до отправки.
## 3. Получите подтверждение
Организатор проверит места и свяжется с вами, чтобы согласовать детали поездки.`,

  homeWhy: `# Почему выбирают нас
## Цена видна заранее
Стоимость для вашей группы считается на сайте до отправки заявки, без скрытых доплат.
## Понятная программа
В каждом туре есть маршрут по дням, список включённых услуг и то, что взять с собой.
## Ответ от организатора
Заявку проверяет сам организатор и связывается с вами в удобном мессенджере или по телефону.`,

  homeHelp: `# Не нашли подходящий тур?
Напишите нам: подскажем маршрут под вашу группу, даты и бюджет.`,

  privacyEn: `This page explains what data the “{{name}}” website receives from you and what happens to it.

## Who processes the data
Organization: {{legalName}}
Tax ID: {{taxId}}
Address: {{address}}
Email: {{email}}
Phone: {{phone}}

## What data we receive
- Tour request: name, phone or email, the chosen tour, date, number of guests and trip option.
- Review: name, rating, review text and, if you give it, your booking number.
- Favorite tours are stored only in your browser. They are not sent to our server.

The site counts visits without cookies and without storing IP addresses: only the page, the date and the source of the visit (for example, the name of a site or messenger) are remembered, to understand where guests come from. If your browser has Do Not Track enabled, visits are not counted. There are no advertising trackers. Cookies are used only by the organizer to sign in to the control panel; visitors are not given any.

## Why we need the data
- The contact from your request lets the organizer confirm the date and availability and get in touch about your trip.
- After the organizer checks it, a review is published on the tour page. The name, rating, text and date are published. The booking number is not shown.

## Who receives the data
The organizer of the tour sees your request. To learn about new requests quickly, the organizer may receive a Telegram notification that contains the request details. Telegram servers are located outside Kyrgyzstan. We do not sell data and do not pass it to advertising services.

## How long we keep the data
Request data is kept as long as it is needed to organize the trip and to contact you. Reviews stay on the site until the organizer removes them.

## Your rights
You can ask to see, correct or delete your data, including a request or a review, and withdraw your consent to processing. To do so, write to the organizer and give your booking number or the name used in the review.`,

  termsEn: `## Request and confirmation
A request on the site is not a final booking. The organizer checks the date and availability and contacts you using the details you left. The trip is agreed once the organizer confirms it.

## Who provides the services
Organization: {{legalName}}
Status: {{orgRole}}
Register or license number: {{licenseNumber}}
Tax ID: {{taxId}}
Registration: {{registration}}

## Price
The total is calculated on the site: the price per person multiplied by the number of guests, plus the guide fee if you choose a guide. What the price includes and what it does not is shown on the tour page. If the price changes before you send your request, the site shows the new calculation.

## Payment
Payment is not taken on the site. You agree the payment method and procedure with the organizer when the trip is confirmed.

## Insurance
{{insurance}}

## Changes and cancellation
To change or cancel a request, contact the organizer and give the booking number. Cancellation and refund terms for a trip are shown on the tour page under “Good to know”, if the organizer has added them. If they are not there, clarify the terms before paying.

## Participant responsibility
Before the trip, check the age, difficulty and equipment requirements on the tour page. Tell the organizer about any health limitations that may affect the route.`,

  faqEn: `## How do I book a tour?
Choose a tour in the catalog and press “Book this tour”. Pick the departure date, the trip option and the number of guests, then leave your name and a phone number or email. The price for your group is shown before you send the request.

## Is a request already a booking?
No. The organizer checks the date and availability and contacts you using the details you left. The trip is agreed once the organizer replies.

## How is the price calculated?
The price per person is multiplied by the number of guests. If you choose a guide, a guide fee for the whole group is added. The total is shown in the summary next to the form.

## Can I travel with a guide?
If the chosen option has a guide, a checkbox with its price appears when booking. If there is no such option, this version of the tour runs without a guide.

## Why does a tour have no available dates?
Departures follow a schedule set by the organizer. When there are no upcoming dates, the tour cannot be booked. Write to the organizer: they may suggest another tour or open new dates.

## How do I change or cancel a request?
Contact the organizer and give the booking number shown after you send the request. Cancellation terms for a tour are on its page under “Good to know”, if the organizer has added them.

## How do I save tours I like?
Tap the heart on a tour card. All marked tours are collected on the Favorites page.`,

  homeStepsEn: `# How it works
## 1. Choose a tour
Compare routes in the catalog: each has a program, a duration and a list of what is included in the price.
## 2. Send a request
Enter the date, the number of guests and your contact. The price for your group is shown before you send it.
## 3. Get confirmation
The organizer checks availability and contacts you to agree the trip details.`,

  homeWhyEn: `# Why choose us
## The price is clear upfront
The price for your group is calculated on the site before you send a request, with no hidden extras.
## A clear program
Every tour has a day-by-day route, a list of included services and what to bring.
## A reply from the organizer
The organizer checks each request personally and contacts you by messenger or phone.`,

  homeHelpEn: `# Can't find the right tour?
Write to us: we will suggest a route for your group, dates and budget.`,

  confirmation: `Здравствуйте, {{clientName}}!

Ваша заявка {{bookingId}} подтверждена.

Тур: {{tourTitle}}
Дата выезда: {{departureDate}}
Длительность: {{days}} дн.
Участников: {{people}}
Формат: {{guide}}
Стоимость: {{total}}
Место встречи: {{meetingPoint}}
Что входит в стоимость:{{includes}}
Что не входит:{{excludes}}
Что взять с собой:{{bring}}
Условия отмены: {{cancellation}}

Порядок оплаты согласуем отдельно. Если нужно что-то изменить, ответьте на это сообщение.

{{legalName}}
{{phone}}`,

  contract: `## Договор об оказании туристских услуг № {{bookingId}}
Дата: {{today}}

## Стороны
Исполнитель: {{legalName}}
Статус исполнителя: {{orgRole}}
ИНН исполнителя: {{taxId}}
Регистрация исполнителя: {{registration}}
Адрес исполнителя: {{address}}
Номер в реестре или лицензии: {{licenseNumber}}
Заказчик: {{clientName}}
Контакт заказчика: {{contact}}

## Предмет договора
Исполнитель организует для Заказчика поездку: «{{tourTitle}}», дата выезда {{departureDate}}, длительность {{days}} дн., участников {{people}}. Формат: {{guide}}.
Место встречи: {{meetingPoint}}

## Стоимость и оплата
Общая стоимость поездки: {{total}} (тур {{base}}, услуги гида {{guideCost}}).
Порядок и срок оплаты: ______________________________________________

## Что входит и что не входит в стоимость
В стоимость входит:{{includes}}
В стоимость не входит:{{excludes}}

## Изменение и отмена
Изменение и отмена поездки возможны по обращению Заказчика к Исполнителю с указанием номера заявки.
Условия отмены и возврата: {{cancellation}}

## Страхование
{{insurance}}

## Прочие условия
Заказчик подтверждает, что ознакомился с описанием поездки, условиями бронирования и политикой конфиденциальности на сайте и согласен на обработку персональных данных для организации поездки.

## Подписи
Исполнитель: ______________________  / {{legalName}}
Заказчик: ______________________  / {{clientName}}`,
};
