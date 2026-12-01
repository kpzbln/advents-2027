/* Static calendar content shared by the detail pages. */
globalThis.AdventCalendarData = Object.freeze({
  payot: Object.freeze(
    (() => {
      const giftFiles = {
        1: [
          "PAYOT_01_box_front_illustration.webp",
          "PAYOT_01_SOURCE_30ml_illustration.webp",
        ],
        2: [
          "PAYOT_02_box_front_illustration.webp",
          "PAYOT_02_NUE_GELEE_50ml_illustration.webp",
        ],
        3: [
          "PAYOT_03_box_front_illustration.webp",
          "PAYOT_03_ROSELIFT_5ml_illustration.webp",
        ],
        4: [
          "PAYOT_04_box_front_illustration.webp",
          "PAYOT_04_RITUEL_DOUCEUR_100ml_illustration.webp",
        ],
        5: [
          "PAYOT_05_box_front_illustration.webp",
          "PAYOT_05_NEO_SERUM_5ml_illustration.webp",
        ],
        6: [
          "PAYOT_06_box_front_illustration.webp",
          "PAYOT_06_PATE_GRISE_10ml_illustration.webp",
        ],
        7: [
          "PAYOT_07_box_front_illustration.webp",
          "PAYOT_07_NUE_LOTION_TONIQUE_20ml_illustration.webp",
        ],
        8: [
          "PAYOT_08_box_front_illustration.webp",
          "PAYOT_08_STICK_LEVRES_4g_illustration.webp",
        ],
        9: [
          "PAYOT_09_box_front_corrected_illustration.webp",
          "PAYOT_09_ESSENTIEL_SHAMPOO_25ml_illustration.webp",
        ],
        10: [
          "PAYOT_10_box_front_illustration.webp",
          "PAYOT_10_ESSENTIEL_CONDITIONER_25ml_illustration.webp",
        ],
        11: [
          "PAYOT_11_box_front_illustration.webp",
          "PAYOT_11_PATE_GRISE_MASK_15ml_illustration.webp",
        ],
        12: [
          "PAYOT_12_box_front_illustration.webp",
          "PAYOT_12_MY_PAYOT_CREME_VITAMINEE_15ml_illustration.webp",
        ],
        13: [
          "PAYOT_13_box_front_illustration.webp",
          "PAYOT_13_NUE_MASQUE_PEELING_INTENSE_4ml_illustration.webp",
        ],
        14: [
          "PAYOT_14_box_front_illustration.webp",
          "PAYOT_14_RITUEL_DOUCEUR_SCRUB_25ml_illustration.webp",
        ],
        15: [
          "PAYOT_15_box_front_illustration.webp",
          "PAYOT_15_SUPREME_EYE_5ml_illustration.webp",
        ],
        16: [
          "PAYOT_16_box_front_illustration.webp",
          "PAYOT_16_MY_PAYOT_CLEANSING_MASK_15ml_illustration.webp",
        ],
        17: [
          "PAYOT_17_box_front_illustration.webp",
          "PAYOT_17_PATE_GRISE_EMULSION_15ml_illustration.webp",
        ],
        18: [
          "PAYOT_18_box_front_illustration.webp",
          "PAYOT_18_RITUEL_DOUCEUR_HAND_CREAM_30ml_illustration.webp",
        ],
        19: [
          "PAYOT_19_box_front_illustration.webp",
          "PAYOT_19_MY_PAYOT_HUILE_BONNE_5ml_illustration.webp",
        ],
        20: [
          "PAYOT_20_box_front_illustration.webp",
          "PAYOT_20_SOURCE_MASQUE_15ml_illustration.webp",
        ],
        21: [
          "PAYOT_21_box_front_illustration.webp",
          "PAYOT_21_LISSE_SLEEPING_CREME_30ml_illustration.webp",
        ],
        22: [
          "PAYOT_22_box_front_illustration.webp",
          "PAYOT_22_NUE_EAU_MICELLAIRE_100ml_illustration.webp",
        ],
        23: [
          "PAYOT_23_box_front_illustration.webp",
          "PAYOT_23_PATE_GRISE_CLEANSING_GEL_50ml_illustration.webp",
        ],
        24: [
          "PAYOT_24_box_front_illustration.webp",
          "PAYOT_24_SOURCE_INFUSION_125ml_illustration.webp",
        ],
      };

      const giftDetails = {
        1: {
          caption: "Source Crème hydratante, 30 мл",
          category: "Увлажнение",
          description:
            "Увлажняющий крем для нормальной и сухой кожи. Нежная забота для ощущения мягкости и комфорта каждый день.",
        },
        2: {
          caption: "Nue Gelée démaquillante D’Tox, 50 мл",
          category: "Снятие макияжа",
          description:
            "Очищающий гель для снятия макияжа. Первый шаг вечернего ухода, чтобы оставить дневные заботы позади и подарить коже ощущение чистоты.",
        },
        3: {
          caption: "Roselift Crème liftante regard, 5 мл",
          category: "Уход вокруг глаз",
          description:
            "Крем с лифтинг-эффектом для кожи вокруг глаз из линии Roselift. Бережная забота о деликатной зоне для более свежего взгляда.",
        },
        4: {
          caption: "Rituel Douceur Lait hydratant corps, 100 мл",
          category: "Уход за телом",
          description:
            "Увлажняющее молочко для тела с нежной текстурой. Приятное продолжение душа для мягкой кожи и ощущения комфорта.",
        },
        5: {
          caption: "NEO-SERUM Concentre revitalisant, 5 мл",
          category: "Восстановление кожи",
          description:
            "Восстанавливающая сыворотка-концентрат для лица. Дополнительная забота для дней, когда коже хочется чуть больше внимания.",
        },
        6: {
          caption: "Pâte Grise Pate originale stop bouton, 10 мл",
          category: "Локальный уход",
          description:
            "Паста для точечного ухода за отдельными несовершенствами. Маленький помощник из линии Pâte Grise, который удобно держать под рукой.",
        },
        7: {
          caption: "Nue Lotion tonique éclat, 20 мл",
          category: "Тонизирование",
          description:
            "Тоник для свежести и сияния кожи. Дополняет очищение и помогает превратить привычный уход в приятный ежедневный ритуал.",
        },
        8: {
          caption: "Stick lèvres hydratant apaisant, 4 г",
          category: "Уход за губами",
          description:
            "Увлажняющий и успокаивающий бальзам для губ. Небольшая ежедневная забота для ощущения мягкости и комфорта.",
        },
        9: {
          caption: "Essentiel Shampoing doux biome-friendly, 25 мл",
          category: "Уход за волосами",
          description:
            "Мягкий шампунь для очищения волос и кожи головы. Начало простого ритуала ухода с ощущением свежести и чистоты.",
        },
        10: {
          caption: "Essentiel Après-shampoing biome-friendly, 25 мл",
          category: "Уход за волосами",
          description:
            "Кондиционер для ухода за волосами после мытья. Дополняет шампунь Essentiel и помогает сделать волосы мягче и послушнее.",
        },
        11: {
          caption: "Pâte Grise Masque purifiant reequilibrant, 15 мл",
          category: "Очищающая маска",
          description:
            "Очищающая маска для лица с балансирующим действием. Для небольшого домашнего ритуала и приятного ощущения чистой кожи.",
        },
        12: {
          caption: "My Payot Crème vitaminée éclat, 15 мл",
          category: "Сияние кожи",
          description:
            "Витаминный крем для лица из линии My Payot. Ежедневная забота для красивого сияния и свежего, отдохнувшего вида кожи.",
        },
        13: {
          caption: "Nue Masque peeling intense, 4 мл",
          category: "Обновление кожи",
          description:
            "Маска-пилинг для обновления кожи лица. Маленький формат, чтобы познакомиться со средством и дополнить свой привычный уход.",
        },
        14: {
          caption: "Rituel Douceur Gommage crème fondant corps, 25 мл",
          category: "Уход за телом",
          description:
            "Крем-скраб для тела с тающей текстурой. Дополняет уход отшелушиванием и оставляет приятное ощущение гладкой, мягкой кожи.",
        },
        15: {
          caption: "Suprême Creme yeux jeunesse, 5 мл",
          category: "Уход вокруг глаз",
          description:
            "Крем для кожи вокруг глаз из линии Suprême. Забота о нежной коже и приятное завершение ежедневного ухода.",
        },
        16: {
          caption: "My Payot Masque nettoyant éclat, 15 мл",
          category: "Очищающая маска",
          description:
            "Очищающая маска для лица из линии My Payot. Несколько минут для себя, ощущения свежести и красивого сияния кожи.",
        },
        17: {
          caption: "Pâte Grise Émulsion matifiante hydratante, 15 мл",
          category: "Матирующий уход",
          description:
            "Увлажняющая и матирующая эмульсия для жирной и комбинированной кожи. Ежедневный уход, который сочетает комфорт и более матовый вид кожи.",
        },
        18: {
          caption: "Rituel Douceur Crème nourrissante mains velours, 30 мл",
          category: "Уход за руками",
          description:
            "Питательный крем для рук с бархатистым финишем. Маленький перерыв на заботу о себе и приятное ощущение мягкой кожи.",
        },
        19: {
          caption: "My Payot Huile bonne mine éclat, 5 мл",
          category: "Сияние кожи",
          description:
            "Масло для лица с витамином C из линии My Payot. Дополнительная забота для мягкости кожи и красивого естественного сияния.",
        },
        20: {
          caption: "Source Masque baume réhydratant, 15 мл",
          category: "Увлажняющая маска",
          description:
            "Увлажняющая маска-бальзам для лица с обволакивающей текстурой. Для спокойного вечера и ощущения комфорта, когда коже хочется дополнительного увлажнения.",
        },
        21: {
          caption: "Lisse Sleeping crème resurfaçante, 30 мл",
          category: "Ночной уход",
          description:
            "Восстанавливающий ночной крем для лица из линии Lisse, направленный на разглаживание кожи. Завершающий шаг вечернего ухода, пока впереди — время отдыха.",
        },
        22: {
          caption: "Nue Eau micellaire démaquillante visage et yeux, 100 мл",
          category: "Снятие макияжа",
          description:
            "Мицеллярная вода для снятия макияжа с лица и глаз. Помогает освободить кожу от дневных загрязнений и начать вечер с ощущения чистоты.",
        },
        23: {
          caption: "Pâte Grise Gelée nettoyante moussante purifiante, 50 мл",
          category: "Очищение лица",
          description:
            "Пенящийся гель для очищения кожи, склонной к несовершенствам. Ежедневный шаг ухода из линии Pâte Grise для свежести и ощущения чистоты.",
        },
        24: {
          caption: "Source Infusion hydratante repulpante, 125 мл",
          category: "Увлажнение",
          description:
            "Увлажняющий лосьон для лица из линии Source. Дополняет ежедневный уход, даря коже ощущение свежести, комфорта и наполненности.",
        },
      };
      return { giftFiles, giftDetails };
    })(),
  ),
  helloKitty: Object.freeze(
    (() => {
      const gifts = {
        1: {
          caption: "Hello Kitty — зимний праздничный костюм",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Hello Kitty в красной шапочке и шарфе, украшенная маленькой праздничной деталью.",
          image: "img/advent-hello-kitty/gifts/01.webp",
        },
        2: {
          caption: "Lala — розовый зимний образ",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Lala в розовой шапочке с голубым бантом и маленьким подарком.",
          image: "img/advent-hello-kitty/gifts/02.webp",
        },
        3: {
          caption: "Двойной модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для двух коллекционных фигурок.",
          image: "img/advent-hello-kitty/gifts/03,08,12,18.webp",
        },
        4: {
          caption: "Kiki — мятная шапочка и подарок",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Kiki в мятной шапочке с праздничным подарком в руках.",
          image: "img/advent-hello-kitty/gifts/04.webp",
        },
        5: {
          caption: "Праздничная ёлочка на подставке",
          category: "Праздничный аксессуар",
          description:
            "Миниатюрная ёлочка с золотой звездой, красными и белыми украшениями.",
          image: "img/advent-hello-kitty/gifts/05.webp",
        },
        6: {
          caption: "Одинарный модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для одной коллекционной фигурки.",
          image: "img/advent-hello-kitty/gifts/06,20.webp",
        },
        7: {
          caption: "Tuxedo Sam — праздничный снеговик",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Tuxedo Sam в образе снеговика с цилиндром и ярким зимним шарфом.",
          image: "img/advent-hello-kitty/gifts/07.webp",
        },
        8: {
          caption: "Двойной модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для двух коллекционных фигурок.",
          image: "img/advent-hello-kitty/gifts/03,08,12,18.webp",
        },
        9: {
          caption: "Подарочная коробка с бантом",
          category: "Праздничный аксессуар",
          description:
            "Миниатюрная коробка с красным бантом, золотыми звёздами и праздничными украшениями.",
          image: "img/advent-hello-kitty/gifts/09.webp",
        },
        10: {
          caption: "Узкий треугольный модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный узкий треугольный элемент для оформления коллекционной композиции.",
          image: "img/advent-hello-kitty/gifts/10,15.webp",
        },
        11: {
          caption: "Chococat — костюм праздничной ёлочки",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Chococat в зелёном костюме ёлочки с золотой звездой.",
          image: "img/advent-hello-kitty/gifts/11.webp",
        },
        12: {
          caption: "Двойной модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для двух коллекционных фигурок.",
          image: "img/advent-hello-kitty/gifts/03,08,12,18.webp",
        },
        13: {
          caption: "My Melody — тёплый зимний наряд",
          category: "Коллекционная фигурка",
          description:
            "Фигурка My Melody в розовой шапочке, шарфе и праздничном зимнем костюме.",
          image: "img/advent-hello-kitty/gifts/13.webp",
        },
        14: {
          caption: "Голубой футляр Hello Kitty для брелока",
          category: "Футляр для брелока",
          description:
            "Прозрачно-голубой мини-футляр с силуэтом Hello Kitty и металлическим креплением.",
          image: "img/advent-hello-kitty/gifts/14,19.webp",
        },
        15: {
          caption: "Одинарный треугольный модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный одинарный треугольный элемент для оформления коллекционной композиции.",
          image: "img/advent-hello-kitty/gifts/10,15.webp",
        },
        16: {
          caption: "Pochacco — костюм ёлочки",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Pochacco в зелёном костюме ёлочки с праздничной звездой.",
          image: "img/advent-hello-kitty/gifts/16.webp",
        },
        17: {
          caption: "Pompompurin — праздничный олень",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Pompompurin с оленьими рожками и зимними праздничными украшениями.",
          image: "img/advent-hello-kitty/gifts/17.webp",
        },
        18: {
          caption: "Двойной модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для двух коллекционных фигурок.",
          image: "img/advent-hello-kitty/gifts/03,08,12,18.webp",
        },
        19: {
          caption: "Голубой футляр Hello Kitty для брелока",
          category: "Футляр для брелока",
          description:
            "Прозрачно-голубой мини-футляр с силуэтом Hello Kitty и металлическим креплением.",
          image: "img/advent-hello-kitty/gifts/14,19.webp",
        },
        20: {
          caption: "Одинарный модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный прямоугольный элемент с местом для одной коллекционной фигурки.",
          image: "img/advent-hello-kitty/gifts/06,20.webp",
        },
        21: {
          caption: "Kuromi — праздничный оленёнок",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Kuromi в зимнем костюме с оленьими рожками и праздничной шапочкой.",
          image: "img/advent-hello-kitty/gifts/21.webp",
        },
        22: {
          caption: "Подарочная коробка со снежинками",
          category: "Праздничный аксессуар",
          description:
            "Розовая коробка с красной лентой, белыми снежинками и золотой звездой.",
          image: "img/advent-hello-kitty/gifts/22.webp",
        },
        23: {
          caption: "Двойной треугольный модуль красной подставки",
          category: "Элемент для демонстрации",
          description:
            "Красный двойной треугольный элемент для оформления коллекционной композиции.",
          image: "img/advent-hello-kitty/gifts/23.webp",
        },
        24: {
          caption: "Hello Kitty — праздничный олений образ",
          category: "Коллекционная фигурка",
          description:
            "Фигурка Hello Kitty в красно-зелёном зимнем наряде с праздничным головным убором.",
          image: "img/advent-hello-kitty/gifts/24.webp",
        },
      };
      return gifts;
    })(),
  ),
  kinder: Object.freeze({
    // Product quantities describe one daily door, not the total in the calendar.
    products: Object.freeze({
      "kinder-love": {
        title: "Kinder Love Mini",
        category:
          "\u0428\u043e\u043a\u043e\u043b\u0430\u0434\u043d\u043e\u0435 \u0441\u0435\u0440\u0434\u0446\u0435",
        quantity: "1 шт.",
        description: "Одно маленькое шоколадное сердце — сладкое признание только для тебя.",
        image: "img/advent-kinder/products/kinder-love.webp",
      },
      "mini-eggs-green": {
        title: "Kinder Mini Eggs",
        category:
          "\u042f\u0439\u0446\u043e \u0432 \u0437\u0435\u043b\u0451\u043d\u043e\u0439 \u0444\u043e\u043b\u044c\u0433\u0435",
        quantity: "1 шт.",
        description: "Одно шоколадное яйцо в зелёной фольге. Маленький сюрприз для твоей сладкой паузы.",
        image: "img/advent-kinder/products/mini-eggs-green.webp",
      },
      "mini-eggs-blue": {
        title: "Kinder Mini Eggs",
        category:
          "\u042f\u0439\u0446\u043e \u0432 \u0441\u0438\u043d\u0435\u0439 \u0444\u043e\u043b\u044c\u0433\u0435",
        quantity: "1 шт.",
        description: "Одно шоколадное яйцо в синей фольге — немного сладкого волшебства для этого дня.",
        image: "img/advent-kinder/products/mini-eggs-blue.webp",
      },
      "kinder-bueno": {
        title: "Kinder Bueno",
        category:
          "\u0428\u043e\u043a\u043e\u043b\u0430\u0434\u043d\u044b\u0439 \u0431\u0430\u0442\u043e\u043d\u0447\u0438\u043a",
        quantity: "1 \u0448\u0442.",
        description: "Один батончик Kinder Bueno. Устрой себе маленький перерыв и насладись им без спешки.",
        image: "img/advent-kinder/products/kinder-bueno.webp",
      },
      "kinder-country": {
        title: "Kinder Country",
        category:
          "\u0428\u043e\u043a\u043e\u043b\u0430\u0434\u043d\u044b\u0439 \u0431\u0430\u0442\u043e\u043d\u0447\u0438\u043a",
        quantity: "1 шт.",
        description: "Один батончик Kinder Country — маленькая сладкая радость к любимому чаю.",
        image: "img/advent-kinder/products/kinder-country.webp",
      },
      "schoko-bons": {
        title: "Schoko-Bons",
        category:
          "Шоколадная конфета",
        quantity: "1 шт.",
        description: "Одна конфета Schoko-Bons. Разверни её и добавь этому дню немного сладости.",
        image: "img/advent-kinder/products/schoko-bons.webp",
      },
    }),
    days: Object.freeze({
      1: { type: "gift", product: "mini-eggs-blue" },
      2: { type: "gift", product: "kinder-love" },
      3: { type: "gift", product: "mini-eggs-blue" },
      4: { type: "gift", product: "schoko-bons" },
      5: {
        type: "game",
        title:
          "\u0418\u0433\u0440\u0430 \u0441 \u043f\u043e\u0434\u0430\u0440\u043a\u043e\u043c",
        description:
          "\u041e\u0442\u043a\u0440\u043e\u0439 \u043f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u0443\u044e \u0438\u0433\u0440\u0443 Kinder \u043f\u043e QR-\u043a\u043e\u0434\u0443.",
        qr: "05.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nao",
      },
      6: { type: "gift", product: "mini-eggs-green" },
      7: { type: "gift", product: "kinder-country" },
      8: {
        type: "game",
        title:
          "\u0412\u043e\u043b\u0448\u0435\u0431\u043d\u0430\u044f \u0437\u0432\u0435\u0437\u0434\u0430",
        description:
          "\u0422\u0435\u0431\u044f \u0436\u0434\u0451\u0442 \u043f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u0430\u044f \u0438\u0433\u0440\u0430 Kinder.",
        qr: "08.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nat",
      },
      9: { type: "gift", product: "kinder-love" },
      10: { type: "gift", product: "mini-eggs-green" },
      11: { type: "gift", product: "kinder-love" },
      12: {
        type: "game",
        title:
          "\u0421\u043d\u0435\u0436\u043d\u0430\u044f \u0438\u0433\u0440\u0430",
        description:
          "\u0417\u0438\u043c\u043d\u0438\u0439 \u0441\u044e\u0440\u043f\u0440\u0438\u0437 Kinder \u043f\u043e QR-\u043a\u043e\u0434\u0443.",
        qr: "12.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nath",
      },
      13: { type: "gift", product: "mini-eggs-green" },
      14: { type: "gift", product: "schoko-bons" },
      15: {
        type: "game",
        title:
          "\u0417\u0432\u043e\u043d\u043a\u0430\u044f \u0438\u0433\u0440\u0430",
        description:
          "\u041d\u0430\u0439\u0434\u0438 \u0441\u0432\u043e\u0439 \u043f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u044b\u0439 \u0441\u044e\u0440\u043f\u0440\u0438\u0437 Kinder.",
        qr: "15.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214naf",
      },
      16: { type: "gift", product: "mini-eggs-blue" },
      17: { type: "gift", product: "kinder-love" },
      18: { type: "gift", product: "mini-eggs-blue" },
      19: {
        type: "game",
        title: "\u0418\u0433\u0440\u0430 \u0441 \u044f\u0439\u0446\u043e\u043c",
        description:
          "\u041f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u0430\u044f \u0438\u0433\u0440\u0430 Kinder \u043f\u043e QR-\u043a\u043e\u0434\u0443.",
        qr: "19.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nafi",
      },
      20: { type: "gift", product: "schoko-bons" },
      21: { type: "gift", product: "kinder-country" },
      22: { type: "gift", product: "schoko-bons" },
      23: {
        type: "game",
        title:
          "\u041f\u0440\u0430\u0437\u0434\u043d\u0438\u0447\u043d\u0430\u044f \u0438\u0433\u0440\u0430",
        description:
          "\u0417\u0438\u043c\u043d\u0438\u0439 \u0441\u044e\u0440\u043f\u0440\u0438\u0437 Kinder \u043f\u043e QR-\u043a\u043e\u0434\u0443.",
        qr: "23.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nasi",
      },
      24: { type: "gift", product: "kinder-country" },
      25: { type: "gift", product: "mini-eggs-blue" },
      26: { type: "gift", product: "schoko-bons" },
      27: {
        type: "game",
        title:
          "\u0412\u043e\u043b\u0448\u0435\u0431\u043d\u0430\u044f \u0438\u0433\u0440\u0430",
        description:
          "\u0424\u0438\u043d\u0430\u043b\u044c\u043d\u044b\u0439 QR-\u0441\u044e\u0440\u043f\u0440\u0438\u0437 Kinder \u044d\u0442\u043e\u0433\u043e \u043c\u0435\u0441\u044f\u0446\u0430.",
        qr: "27.webp",
        url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214nase",
      },
      28: { type: "gift", product: "mini-eggs-green" },
      29: { type: "gift", product: "kinder-love" },
      30: { type: "gift", product: "mini-eggs-green" },
      31: { type: "gift", product: "kinder-bueno" },
    }),
    generalGame: {
      title:
        "\u0421\u043e\u0437\u0434\u0430\u0439 \u0432\u043e\u043b\u0448\u0435\u0431\u043d\u0443\u044e \u0441\u043a\u0430\u0437\u043a\u0443",
      url: "https://\u043a\u0438\u043d\u0434\u0435\u0440.\u0440\u0444/seasonal_ny/214n",
    },
  }),
});
