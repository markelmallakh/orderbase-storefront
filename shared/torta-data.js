/* =====================================================================
   Torta Pâtisserie — demo catalogue (dummy brand for OrderBase demos)
   One source for both storefront designs and the dashboard.
   Each product carries an `art` recipe drawn by torta-art.js and a `tone`
   (the backdrop colour Premium paints behind it).
   ===================================================================== */
(function (root) {
  "use strict";

  var C = {
    choc: "#3B1C10", choc2: "#5A2C17", cocoa: "#6E3A20", sponge: "#E2B676", vanilla: "#F1D9A6", cream: "#FBF1E2", ivory: "#F7EBDD",
    red: "#B3122B", velvet: "#9E1B2B", pink: "#EFB7C3", pistachio: "#A9C27A", caramel: "#C27A35", lotus: "#B9662C", mango: "#F6B02E", berry: "#C22A3A", gold: "#C9A36A"
  };

  var CONFIG = {
    brand: "Torta",
    tagline: "Pâtisserie · Cairo",
    currency: "EGP",
    deliveryFee: 60,
    freeShippingAt: 1500,
    announcement: "Free delivery on orders over 1,500 EGP — use code <b>TORTA10</b> for 10% off your first order",
    phone: "+20 100 555 8686",
    email: "hello@torta.demo",
    whatsapp: "+20 100 555 8686"
  };

  var PROMO_CODES = { TORTA10: { type: "percent", value: 10 }, SWEET50: { type: "amount", value: 50 }, BIRTHDAY20: { type: "percent", value: 20 } };

  var CLEAN = "b01 b02 b04 b05 b06 b07 c01 c03 c04 c05 c06 c08 d01 d02 d03 d04 d05 d06 d07 d08 d09 d10 d11 g02 g03 j01 j05 j06".split(" ");
  var CATEGORIES = [
    { slug: "cakes", name: "Cakes", line: "Layered, dripped and finished by hand", tone: "#FF4F81", tint: "#FFE4EC", img: "img/products/c01.jpg", subs: ["Signature cakes", "Celebration", "Fruit cakes"] },
    { slug: "jars", name: "Dessert Jars", line: "Spoonable layers, sealed fresh", tone: "#FFB21E", tint: "#FFF2CF", img: "img/products/j02.jpg", subs: ["Cheesecake jars", "Classic jars", "Fruit jars"] },
    { slug: "biscuits", name: "Biscuits & Cookies", line: "Baked every morning, boxed warm", tone: "#FF7A3D", tint: "#FFE8D9", img: "img/products/b01.jpg", subs: ["Cookies", "Shortbread", "Oriental"] },
    { slug: "petits", name: "Petits Desserts", line: "Tarts, éclairs, macarons and slices", tone: "#2FC79A", tint: "#DAF6EC", img: "img/products/d05.jpg", subs: ["Tarts", "Éclairs & choux", "Slices", "Cupcakes", "Macarons"] },
    { slug: "gifts", name: "Gift Boxes", line: "Wrapped, ribboned, ready to give", tone: "#9B7BFF", tint: "#EEE8FF", img: "img/products/g01.jpg", subs: ["Gift boxes"] }
  ];

  var CAKE_SIZES = ['6" · serves 6–8', '8" · serves 10–14', '10" · serves 16–20'];
  var CAKE_SIZE_X = [1, 1.45, 1.95];
  var BOX_SIZES = ["Box of 6", "Box of 12", "Box of 24"];
  var BOX_SIZE_X = [1, 1.85, 3.4];

  function P(o) { return o; }
  var PRODUCTS = [
    /* ---------------- CAKES ---------------- */
    P({ id: "c01", name: "Midnight Chocolate Fudge", cat: "cakes", sub: "Signature cakes", price: 1150, old: 0, rating: 4.9, reviews: 412, badge: "Best seller", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#FF4F81",
      short: "70% dark chocolate, salted caramel heart, glossy ganache drip.",
      desc: "Our most-ordered cake. Three layers of moist 70% cocoa sponge, a ribbon of salted caramel and whipped chocolate ganache, finished with a mirror-glossy drip and Amarena cherries.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 465,
      art: { kind: "cake", drip: "#2E140A", coat: "#5A2C17", stand: "porcelain", layers: [
        { name: "Chocolate ganache", c: "#4A2414", h: 0.5, t: "cream" }, { name: "70% cocoa sponge", c: "#5E2E19", h: 1, t: "sponge" }, { name: "Salted caramel", c: "#C27A35", h: 0.35, t: "jam" },
        { name: "70% cocoa sponge", c: "#5E2E19", h: 1, t: "sponge" }, { name: "Whipped ganache", c: "#7A4128", h: 0.5, t: "cream" }, { name: "70% cocoa sponge", c: "#5E2E19", h: 1, t: "sponge" }],
        toppings: [{ t: "cherry", n: 7, r: 0.74 }, { t: "rosette", c: "#6B341C", n: 7, r: 0.74, a0: 0.45 }], scatter: [{ c: ["#D9B25B"], n: 18, shape: "flake", min: 2, max: 4 }] } }),
    P({ id: "c02", name: "Red Velvet Royale", cat: "cakes", sub: "Signature cakes", price: 1050, old: 1180, rating: 4.8, reviews: 296, badge: "Sale", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#4DA8FF",
      short: "Buttermilk red velvet, tangy cream-cheese frosting, fresh raspberries.",
      desc: "Velvety buttermilk sponge with a whisper of cocoa, layered and wrapped in whipped cream-cheese frosting, crowned with raspberries and crumbs of red velvet.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 430,
      art: { kind: "cake", style: "frosted", coat: "#F6ECE2", stand: "blush", sideCrumbs: ["#9E1B2B", "#B3243A", "#7E1422"], layers: [
        { name: "Cream-cheese frosting", c: "#F7EEE3", h: 0.4, t: "cream" }, { name: "Red velvet sponge", c: "#9E1B2B", h: 1, t: "sponge" }, { name: "Cream-cheese frosting", c: "#F7EEE3", h: 0.4, t: "cream" },
        { name: "Red velvet sponge", c: "#9E1B2B", h: 1, t: "sponge" }, { name: "Cream-cheese frosting", c: "#F7EEE3", h: 0.4, t: "cream" }, { name: "Red velvet sponge", c: "#9E1B2B", h: 1, t: "sponge" }],
        toppings: [{ t: "rosette", c: "#F8EFE6", n: 8, r: 0.76 }, { t: "raspberry", n: 8, r: 0.76, a0: 0.39 }], scatter: [{ c: ["#9E1B2B", "#B3243A"], n: 50, min: 1.4, max: 3 }] } }),
    P({ id: "c03", name: "Pistachio Rose", cat: "cakes", sub: "Signature cakes", price: 1350, old: 0, rating: 5.0, reviews: 188, badge: "New", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#FF4F81",
      short: "Sicilian pistachio sponge, rose-water cream, raspberry jam, gold leaf.",
      desc: "Our pastry chef's love letter to the Levant: Sicilian pistachio sponge, rose-scented chantilly and a sharp raspberry jam, coated in pistachio buttercream and crushed nuts.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts"], kcal: 480,
      art: { kind: "cake", style: "frosted", coat: "#C9D9A2", stand: "gold", sideCrumbs: ["#7FA548", "#9CBE5E", "#5E8A33", "#B7D27A"], layers: [
        { name: "Pistachio buttercream", c: "#CFDDA9", h: 0.4, t: "cream" }, { name: "Pistachio sponge", c: "#B5C47A", h: 1, t: "sponge" }, { name: "Raspberry jam", c: "#B3132E", h: 0.25, t: "jam" },
        { name: "Rose chantilly", c: "#F6D8DD", h: 0.45, t: "cream" }, { name: "Pistachio sponge", c: "#B5C47A", h: 1, t: "sponge" }, { name: "Rose chantilly", c: "#F6D8DD", h: 0.45, t: "cream" }, { name: "Pistachio sponge", c: "#B5C47A", h: 1, t: "sponge" }],
        toppings: [{ t: "rosette", c: "#F4C9D2", n: 9, r: 0.78 }, { t: "pistachio", n: 5, r: 0.38, a0: 0.2 }], scatter: [{ c: ["#D9B25B", "#E8C878"], n: 22, shape: "flake", min: 2.4, max: 5 }] } }),
    P({ id: "c04", name: "Lotus Caramel Crunch", cat: "cakes", sub: "Signature cakes", price: 1100, old: 0, rating: 4.9, reviews: 351, badge: "Best seller", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#4DA8FF",
      short: "Biscoff sponge, caramelised-biscuit cream and a crunchy praline layer.",
      desc: "Spiced Biscoff sponge layered with caramelised-biscuit mousse and a crunchy praline feuilletine, finished with a warm caramel drip and whole Lotus biscuits.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 455,
      art: { kind: "cake", drip: "#B46A2C", coat: "#F2DFC4", stand: "wood", layers: [
        { name: "Biscoff mousse", c: "#E7C79F", h: 0.5, t: "cream" }, { name: "Spiced sponge", c: "#C9925B", h: 1, t: "sponge" }, { name: "Praline crunch", c: "#A86A34", h: 0.3, t: "crunch" },
        { name: "Biscoff mousse", c: "#E7C79F", h: 0.5, t: "cream" }, { name: "Spiced sponge", c: "#C9925B", h: 1, t: "sponge" }],
        toppings: [{ t: "lotus", n: 6, r: 0.72 }, { t: "rosette", c: "#F4E4CC", n: 6, r: 0.72, a0: 0.52 }], scatter: [{ c: ["#B9662C", "#8E4A1C"], n: 40, min: 1.6, max: 3.4 }] } }),
    P({ id: "c05", name: "Strawberry Shortcake", cat: "cakes", sub: "Fruit cakes", price: 980, old: 0, rating: 4.8, reviews: 224, badge: "", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#9B7BFF",
      short: "Vanilla bean chiffon, Chantilly cream and fresh Egyptian strawberries.",
      desc: "Cloud-light vanilla chiffon, soaked in strawberry syrup, stacked with Chantilly cream and sliced strawberries, then lightly scraped so every layer shows.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 360,
      art: { kind: "cake", style: "semi", coat: "#FBF4EA", stand: "porcelain", layers: [
        { name: "Chantilly cream", c: "#FBF3E8", h: 0.45, t: "cream" }, { name: "Vanilla chiffon", c: "#EBC98A", h: 1, t: "sponge" }, { name: "Strawberries & cream", c: "#FBF0E6", h: 0.5, t: "fruit", fc: "#E2364A" },
        { name: "Vanilla chiffon", c: "#EBC98A", h: 1, t: "sponge" }, { name: "Strawberries & cream", c: "#FBF0E6", h: 0.5, t: "fruit", fc: "#E2364A" }, { name: "Vanilla chiffon", c: "#EBC98A", h: 1, t: "sponge" }],
        toppings: [{ t: "strawberry", n: 8, r: 0.74, s: 1.1 }, { t: "leaf", n: 4, r: 0.4, a0: 0.3 }], top: "#FBF3E8" } }),
    P({ id: "c06", name: "Mango Passion Bloom", cat: "cakes", sub: "Fruit cakes", price: 1050, old: 0, rating: 4.7, reviews: 97, badge: "Limited", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#4DA8FF",
      short: "Coconut sponge, mango mousse and passion-fruit curd. Seasonal.",
      desc: "Toasted coconut sponge with Ewais mango mousse and a tangy passion-fruit curd. Only while the mango season lasts.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 340,
      art: { kind: "cake", style: "semi", coat: "#FFF3D6", stand: "porcelain", top: "#FFC94D", layers: [
        { name: "Mango glaze", c: "#FDBE3B", h: 0.3, t: "jam" }, { name: "Mango mousse", c: "#FFD98A", h: 0.7, t: "cream" }, { name: "Coconut sponge", c: "#F2DDB0", h: 1, t: "sponge" },
        { name: "Passion-fruit curd", c: "#F2A81E", h: 0.25, t: "jam" }, { name: "Mango mousse", c: "#FFD98A", h: 0.7, t: "cream" }, { name: "Coconut sponge", c: "#F2DDB0", h: 1, t: "sponge" }],
        toppings: [{ t: "mango", n: 10, r: 0.76, s: 1.2 }, { t: "leaf", n: 5, r: 0.76, a0: 0.31 }] } }),
    P({ id: "c07", name: "Black Forest Gâteau", cat: "cakes", sub: "Celebration", price: 990, old: 0, rating: 4.7, reviews: 143, badge: "", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#FFB21E",
      short: "Kirsch-free cherry compote, cocoa sponge, whipped cream, chocolate shards.",
      desc: "The classic, done properly: cocoa sponge, sour-cherry compote and vanilla whipped cream, wrapped in chocolate shards and topped with Chantilly and cherries.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 410,
      art: { kind: "cake", style: "frosted", coat: "#FBF2E8", stand: "slate", sideCrumbs: ["#3B1C10", "#5A2C17", "#2A120A"], layers: [
        { name: "Whipped cream", c: "#FBF2E8", h: 0.45, t: "cream" }, { name: "Cocoa sponge", c: "#5A2C17", h: 1, t: "sponge" }, { name: "Sour-cherry compote", c: "#7E1422", h: 0.3, t: "jam" },
        { name: "Whipped cream", c: "#FBF2E8", h: 0.45, t: "cream" }, { name: "Cocoa sponge", c: "#5A2C17", h: 1, t: "sponge" }],
        toppings: [{ t: "rosette", c: "#FBF2E8", n: 8, r: 0.76 }, { t: "cherry", n: 8, r: 0.76, a0: 0.39, s: 0.9 }, { t: "shard", n: 4, r: 0.3, a0: 0.8, s: 0.9 }] } }),
    P({ id: "c08", name: "Hazelnut Praline Dome", cat: "cakes", sub: "Celebration", price: 1250, old: 0, rating: 4.9, reviews: 176, badge: "", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#2FC79A",
      short: "Milk chocolate, roasted hazelnut praline, gianduja truffles.",
      desc: "Milk-chocolate sponge layered with roasted hazelnut praline and gianduja mousse, dripped in milk chocolate and topped with hand-rolled hazelnut truffles.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts", "Soy"], kcal: 490,
      art: { kind: "cake", drip: "#6B3A1E", coat: "#8A5532", stand: "gold", layers: [
        { name: "Gianduja mousse", c: "#9C6A44", h: 0.5, t: "cream" }, { name: "Milk chocolate sponge", c: "#7A4428", h: 1, t: "sponge" }, { name: "Hazelnut praline", c: "#B07A45", h: 0.3, t: "crunch" },
        { name: "Gianduja mousse", c: "#9C6A44", h: 0.5, t: "cream" }, { name: "Milk chocolate sponge", c: "#7A4428", h: 1, t: "sponge" }],
        toppings: [{ t: "truffle", c: "#6B3A1E", n: 7, r: 0.74 }, { t: "gold", n: 7, r: 0.74, a0: 0.45 }], scatter: [{ c: ["#C9A36A", "#A97C46"], n: 40, min: 1.6, max: 3 }] } }),
    P({ id: "c09", name: "Confetti Birthday Cake", cat: "cakes", sub: "Celebration", price: 920, old: 0, rating: 4.8, reviews: 265, badge: "", sizes: CAKE_SIZES, sizeX: CAKE_SIZE_X, tone: "#9B7BFF",
      short: "Funfetti vanilla sponge, vanilla buttercream, sprinkles and candles.",
      desc: "Vanilla sponge baked with rainbow sprinkles, layered with silky Swiss-meringue buttercream. Add a message and we'll pipe it on top.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 400,
      art: { kind: "cake", style: "frosted", coat: "#FBE6EC", stand: "porcelain", beads: "#F7C6D3", layers: [
        { name: "Vanilla buttercream", c: "#FBEFF1", h: 0.4, t: "cream" }, { name: "Funfetti sponge", c: "#F2D9A0", h: 1, t: "sponge" }, { name: "Vanilla buttercream", c: "#FBEFF1", h: 0.4, t: "cream" }, { name: "Funfetti sponge", c: "#F2D9A0", h: 1, t: "sponge" }],
        toppings: [{ t: "candle", c: "#F1C6CF", n: 5, r: 0.55, s: 1 }, { t: "rosette", c: "#FCEFF3", n: 10, r: 0.82, a0: 0.2 }], scatter: [{ c: ["#F25C78", "#55B3E8", "#F7C23A", "#7CCB7A", "#B27BE0"], n: 70, min: 3, max: 5, shape: "rod" }] } }),

    /* ---------------- DESSERT JARS ---------------- */
    P({ id: "j01", name: "Tiramisu Jar", cat: "jars", sub: "Classic jars", price: 185, old: 0, rating: 4.9, reviews: 538, badge: "Best seller", tone: "#FF7A3D",
      short: "Espresso-soaked ladyfingers, mascarpone cream, cocoa dust.",
      desc: "Savoiardi dipped in double-shot espresso, layered with airy mascarpone cream and finished with Valrhona cocoa. Sealed fresh in a glass jar you can keep.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 320,
      art: { kind: "jar", ribbon: "#3B1C10", spoon: "#C9A36A", swirl: "#F6E9D6", layers: [
        { name: "Espresso ladyfingers", c: "#8A5530", h: 0.8, t: "sponge" }, { name: "Mascarpone cream", c: "#F6E9D6", h: 1, t: "mousse" }, { name: "Espresso ladyfingers", c: "#8A5530", h: 0.8, t: "sponge" },
        { name: "Mascarpone cream", c: "#F6E9D6", h: 1, t: "mousse" }, { name: "Cocoa dust", c: "#5A2C17", h: 0.18, t: "crumb" }], toppings: [{ t: "shard", c: "#3B1C10", s: 1.1 }], scatter: { c: ["#5A2C17", "#3B1C10"], n: 50 } } }),
    P({ id: "j02", name: "Lotus Cheesecake Jar", cat: "jars", sub: "Cheesecake jars", price: 175, old: 0, rating: 4.9, reviews: 612, badge: "Best seller", tone: "#4DA8FF",
      short: "Biscoff crumb, no-bake cheesecake, Lotus spread and a whole biscuit.",
      desc: "Buttery Biscoff crumb, whipped no-bake cheesecake and a warm Lotus-spread layer, topped with cream and a whole caramelised biscuit.",
      allergens: ["Gluten", "Milk", "Soy"], kcal: 360,
      art: { kind: "jar", ribbon: "#B9662C", swirl: "#FAEEDD", layers: [
        { name: "Biscoff crumb", c: "#B9763C", h: 0.7, t: "crumb" }, { name: "Vanilla cheesecake", c: "#FBF1DF", h: 1.2, t: "mousse" }, { name: "Lotus spread", c: "#B5672C", h: 0.35, t: "sauce" },
        { name: "Vanilla cheesecake", c: "#FBF1DF", h: 1, t: "mousse" }, { name: "Biscoff crumb", c: "#B9763C", h: 0.3, t: "crumb" }], toppings: [{ t: "lotus", s: 1.4 }] } }),
    P({ id: "j03", name: "Red Velvet Jar", cat: "jars", sub: "Classic jars", price: 170, old: 0, rating: 4.7, reviews: 301, badge: "", tone: "#2FC79A",
      short: "Red velvet crumbs, cream-cheese mousse, raspberry.",
      desc: "Crumbled red velvet sponge, whipped cream-cheese mousse and a sharp raspberry coulis, in four generous layers.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 340,
      art: { kind: "jar", ribbon: "#9E1B2B", swirl: "#FBF1EA", layers: [
        { name: "Red velvet crumb", c: "#9E1B2B", h: 0.9, t: "sponge" }, { name: "Cream-cheese mousse", c: "#FBF1EA", h: 1, t: "mousse" }, { name: "Raspberry coulis", c: "#B3132E", h: 0.25, t: "sauce" },
        { name: "Red velvet crumb", c: "#9E1B2B", h: 0.8, t: "sponge" }, { name: "Cream-cheese mousse", c: "#FBF1EA", h: 0.8, t: "mousse" }], toppings: [{ t: "raspberry", s: 1.5 }], scatter: { c: ["#9E1B2B"], n: 30 } } }),
    P({ id: "j04", name: "Banoffee Jar", cat: "jars", sub: "Classic jars", price: 165, old: 190, rating: 4.6, reviews: 158, badge: "Sale", tone: "#9B7BFF",
      short: "Digestive crumb, dulce de leche, banana, cream.",
      desc: "Buttery digestive crumb, slow-cooked dulce de leche, fresh banana and lightly sweet whipped cream, dusted with dark chocolate.",
      allergens: ["Gluten", "Milk"], kcal: 380,
      art: { kind: "jar", ribbon: "#C27A35", spoon: "#C9A36A", swirl: "#FFF6E4", layers: [
        { name: "Digestive crumb", c: "#C99A5E", h: 0.7, t: "crumb" }, { name: "Dulce de leche", c: "#B8732E", h: 0.4, t: "sauce" }, { name: "Banana & cream", c: "#FFF1C9", h: 1, t: "chunk", fc: "#F4DC7A" },
        { name: "Dulce de leche", c: "#B8732E", h: 0.3, t: "sauce" }, { name: "Whipped cream", c: "#FFF6E4", h: 0.8, t: "mousse" }], scatter: { c: ["#3B1C10"], n: 40, shape: "flake" } } }),
    P({ id: "j05", name: "Mango Coconut Jar", cat: "jars", sub: "Fruit jars", price: 175, old: 0, rating: 4.8, reviews: 122, badge: "Limited", tone: "#FF4F81",
      short: "Coconut sponge, mango mousse, fresh mango cubes.",
      desc: "Toasted coconut sponge, silky mango mousse and fresh Ewais mango cubes, finished with a passion-fruit glaze.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 290,
      art: { kind: "jar", ribbon: "#F2A81E", swirl: "#FFF7E2", layers: [
        { name: "Coconut sponge", c: "#F2DDB0", h: 0.8, t: "sponge" }, { name: "Mango mousse", c: "#FFD27A", h: 1, t: "mousse" }, { name: "Fresh mango", c: "#FFC23D", h: 0.6, t: "chunk", fc: "#F29A1F" },
        { name: "Mango mousse", c: "#FFD27A", h: 0.8, t: "mousse" }, { name: "Passion glaze", c: "#F2A81E", h: 0.25, t: "jelly" }], toppings: [{ t: "mango", s: 1.6, pos: [[278, 112], [322, 116]] }, { t: "leaf", s: 1.2, pos: [[300, 98]] }] } }),
    P({ id: "j06", name: "Nutella Brownie Jar", cat: "jars", sub: "Classic jars", price: 190, old: 0, rating: 4.9, reviews: 444, badge: "", tone: "#FFB21E",
      short: "Fudge brownie chunks, Nutella mousse, hazelnut crunch.",
      desc: "Fudgy brownie chunks, whipped Nutella mousse, a hazelnut feuilletine crunch and a final pour of warm chocolate.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts", "Soy"], kcal: 450,
      art: { kind: "jar", ribbon: "#5A2C17", spoon: "#C9A36A", swirl: "#B98A64", layers: [
        { name: "Brownie chunks", c: "#4A2514", h: 0.9, t: "chunk", fc: "#2E140A" }, { name: "Nutella mousse", c: "#9A6A48", h: 1, t: "mousse" }, { name: "Hazelnut crunch", c: "#B07A45", h: 0.35, t: "crumb" },
        { name: "Nutella mousse", c: "#9A6A48", h: 0.8, t: "mousse" }, { name: "Chocolate pour", c: "#3B1C10", h: 0.3, t: "sauce" }], toppings: [{ t: "truffle", s: 1.4 }] } }),
    P({ id: "j07", name: "Berry Pavlova Jar", cat: "jars", sub: "Fruit jars", price: 180, old: 0, rating: 4.7, reviews: 89, badge: "New", tone: "#4DA8FF",
      short: "Crushed meringue, vanilla cream, mixed berry compote.",
      desc: "Crisp-chewy meringue, vanilla-bean cream and a bright compote of strawberries, raspberries and blueberries.",
      allergens: ["Eggs", "Milk"], kcal: 260,
      art: { kind: "jar", ribbon: "#7E3A6E", swirl: "#FFFAF3", layers: [
        { name: "Berry compote", c: "#8E1E44", h: 0.5, t: "sauce" }, { name: "Vanilla cream", c: "#FFF7EC", h: 0.9, t: "chunk", fc: "#C22A3A" }, { name: "Crushed meringue", c: "#FBF0DD", h: 0.6, t: "crumb" },
        { name: "Berry compote", c: "#8E1E44", h: 0.35, t: "sauce" }, { name: "Vanilla cream", c: "#FFF7EC", h: 0.8, t: "mousse" }], toppings: [{ t: "raspberry", s: 1.2, pos: [[282, 110]] }, { t: "blueberry", s: 1.5, pos: [[318, 112], [302, 92]] }] } }),
    P({ id: "j08", name: "Pistachio Kunafa Jar", cat: "jars", sub: "Cheesecake jars", price: 210, old: 0, rating: 5.0, reviews: 205, badge: "New", tone: "#FF4F81",
      short: "Golden kunafa, pistachio cream, ashta and rose syrup.",
      desc: "Crisp buttered kunafa, Sicilian pistachio cream and silky ashta, drizzled with orange-blossom syrup.",
      allergens: ["Gluten", "Milk", "Tree nuts"], kcal: 420,
      art: { kind: "jar", ribbon: "#6E8F3A", swirl: "#CFE0A6", layers: [
        { name: "Golden kunafa", c: "#D99A45", h: 0.8, t: "crumb" }, { name: "Ashta cream", c: "#FBF6EA", h: 1, t: "mousse" }, { name: "Pistachio cream", c: "#A9C27A", h: 0.6, t: "sauce" },
        { name: "Ashta cream", c: "#FBF6EA", h: 0.8, t: "mousse" }, { name: "Golden kunafa", c: "#D99A45", h: 0.4, t: "crumb" }], scatter: { c: ["#7FA548", "#9CBE5E"], n: 40, shape: "flake" }, toppings: [{ t: "pistachio", s: 1.3, pos: [[290, 104], [312, 110]] }] } }),

    /* ---------------- BISCUITS ---------------- */
    P({ id: "b01", name: "Brown Butter Chocolate Chip", cat: "biscuits", sub: "Cookies", price: 240, old: 0, rating: 4.9, reviews: 721, badge: "Best seller", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#4DA8FF",
      short: "Crisp edges, chewy middle, Belgian chocolate and sea salt.",
      desc: "Nutty brown butter, two kinds of Belgian chocolate and a pinch of Maldon salt. Crisp at the edge, soft in the middle, baked every morning.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 210,
      art: { kind: "cookies", style: "chip", dough: "#C98B4B", chips: ["#3B1C10", "#5A2C17"], salt: true } }),
    P({ id: "b02", name: "Double Dark Chocolate", cat: "biscuits", sub: "Cookies", price: 260, old: 0, rating: 4.8, reviews: 402, badge: "", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#FFB21E",
      short: "Cocoa dough, dark and white chocolate chunks.",
      desc: "A deep cocoa cookie loaded with dark and white chocolate chunks. Best slightly warm.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 225,
      art: { kind: "cookies", style: "double", dough: "#5E301A", chips: ["#F6EBDD", "#2A120A", "#F6EBDD"] } }),
    P({ id: "b03", name: "Raspberry Linzer Hearts", cat: "biscuits", sub: "Shortbread", price: 280, old: 320, rating: 4.7, reviews: 133, badge: "Sale", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#2FC79A",
      short: "Almond shortbread, raspberry jam window, icing sugar.",
      desc: "Buttery almond shortbread sandwiched with seedless raspberry jam and dusted with icing sugar.",
      allergens: ["Gluten", "Milk", "Tree nuts"], kcal: 160,
      art: { kind: "cookies", style: "linzer", dough: "#E0AE6E", jam: "#B3132E", stack: 3 } }),
    P({ id: "b04", name: "Vanilla Bean Sablés", cat: "biscuits", sub: "Shortbread", price: 210, old: 0, rating: 4.6, reviews: 96, badge: "", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#FF4F81",
      short: "French butter shortbread with Madagascar vanilla.",
      desc: "Sandy, melt-in-the-mouth French butter sablés flecked with Madagascar vanilla and rolled in demerara sugar.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 120,
      art: { kind: "cookies", style: "sable", dough: "#E7BC78" } }),
    P({ id: "b05", name: "Date Maamoul", cat: "biscuits", sub: "Oriental", price: 290, old: 0, rating: 4.9, reviews: 318, badge: "", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#9B7BFF",
      short: "Semolina shells, spiced date filling, powdered sugar.",
      desc: "Hand-pressed semolina maamoul filled with Siwa dates, cardamom and a hint of mahlab, finished with powdered sugar.",
      allergens: ["Gluten", "Milk"], kcal: 140,
      art: { kind: "cookies", style: "maamoul", dough: "#D9A866", stack: 3 } }),
    P({ id: "b06", name: "Cocoa Cream Sandwiches", cat: "biscuits", sub: "Cookies", price: 230, old: 0, rating: 4.7, reviews: 187, badge: "New", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#FFB21E",
      short: "Crisp cocoa biscuits, vanilla cream filling.",
      desc: "Two crisp, embossed cocoa biscuits with a thick vanilla-bean cream in the middle. The grown-up version of the one you remember.",
      allergens: ["Gluten", "Milk", "Soy"], kcal: 150,
      art: { kind: "cookies", style: "sandwich", dough: "#3B1C10", cream: "#FFF4E2", stack: 4 } }),
    P({ id: "b07", name: "Salted Caramel Cookies", cat: "biscuits", sub: "Cookies", price: 250, old: 0, rating: 4.8, reviews: 211, badge: "", sizes: BOX_SIZES, sizeX: BOX_SIZE_X, tone: "#2FC79A",
      short: "Caramel chunks, toffee bits, flaky salt.",
      desc: "Golden butter cookies studded with house-made caramel chunks and crunchy toffee, finished with flaky salt.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 215,
      art: { kind: "cookies", style: "chip", dough: "#D9A05C", chips: ["#B8732E", "#8E4A1C", "#E3A85A"], salt: true } }),

    /* ---------------- PETITS DESSERTS ---------------- */
    P({ id: "d01", name: "Paris Éclair Trio", cat: "petits", sub: "Éclairs & choux", price: 255, old: 0, rating: 4.8, reviews: 176, badge: "", tone: "#FFB21E",
      short: "Chocolate, raspberry and pistachio éclairs.",
      desc: "Three crisp choux éclairs: dark chocolate crémeux with gold, raspberry-rose and Sicilian pistachio.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts"], kcal: 260,
      art: { kind: "eclairs", glazes: ["#3B1C10", "#E8A6B6", "#9DBF6E"], decos: ["gold", "drizzle", "pistachio"] } }),
    P({ id: "d02", name: "Mixed Berry Tart", cat: "petits", sub: "Tarts", price: 640, old: 0, rating: 4.9, reviews: 142, badge: "Best seller", tone: "#4DA8FF",
      short: "Pâte sucrée, vanilla crème pâtissière, fresh berries.",
      desc: "Crisp almond pâte sucrée filled with vanilla crème pâtissière and piled with strawberries, raspberries and blueberries.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts"], kcal: 310,
      art: { kind: "tart", crust: "#D49A57", filling: "#F8E7B8", toppings: [{ t: "raspberry", n: 9, s: 1.15 }, { t: "blueberry", n: 12, s: 1.2 }, { t: "strawberry", n: 6, s: 1 }, { t: "leaf", n: 3, s: 0.9 }] } }),
    P({ id: "d03", name: "Lemon Meringue Tart", cat: "petits", sub: "Tarts", price: 590, old: 0, rating: 4.8, reviews: 118, badge: "", tone: "#9B7BFF",
      short: "Sharp lemon curd, torched Italian meringue.",
      desc: "Sharp, silky lemon curd in a buttery shell, crowned with peaks of torched Italian meringue.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 290,
      art: { kind: "tart", crust: "#D9A35E", filling: "#F6D84A", toppings: [{ t: "meringue", n: 14, ring: 0.62, s: 1.05 }, { t: "meringue", n: 7, ring: 0.28, s: 1.1, a0: 0.4, center: "meringue", cs: 1.3 }, { t: "lemon", n: 3, ring: 0.85, s: 1 }] } }),
    P({ id: "d04", name: "Chocolate Ganache Tart", cat: "petits", sub: "Tarts", price: 620, old: 0, rating: 4.9, reviews: 167, badge: "", tone: "#FF4F81",
      short: "Cocoa shell, 64% ganache, salted caramel, gold.",
      desc: "Cocoa sablé shell, a hidden layer of salted caramel and a glossy 64% dark chocolate ganache, finished with gold leaf.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 380,
      art: { kind: "tart", crust: "#6E3A20", filling: "#2E140A", scatter: [{ c: ["#D9B25B", "#E8C878"], n: 24, shape: "flake", min: 2.4, max: 5 }], toppings: [{ t: "ganacheDrop", c: "#4A2414", n: 10, ring: 0.68, s: 1 }, { t: "raspberry", n: 5, ring: 0.68, a0: 0.31, s: 0.9 }] } }),
    P({ id: "d05", name: "French Macarons", cat: "petits", sub: "Macarons", price: 420, old: 0, rating: 4.8, reviews: 254, badge: "", sizes: ["Box of 6", "Box of 12", "Box of 24"], sizeX: [1, 1.8, 3.3], tone: "#2FC79A",
      short: "Six flavours: raspberry, pistachio, salted caramel, lavender…",
      desc: "Almond-meringue shells with smooth ganache and buttercream fillings: raspberry, pistachio, salted caramel, lavender honey, dark chocolate and orange blossom.",
      allergens: ["Eggs", "Milk", "Tree nuts"], kcal: 90,
      art: { kind: "macarons", colors: ["#E9A6B8", "#B9D99A", "#F3D27A", "#C9A7E0", "#8C5A3C", "#F4C9A8"] } }),
    P({ id: "d06", name: "Double Chocolate Cupcakes", cat: "petits", sub: "Cupcakes", price: 270, old: 0, rating: 4.7, reviews: 198, badge: "", sizes: ["Box of 3", "Box of 6", "Box of 12"], sizeX: [1, 1.9, 3.6], tone: "#4DA8FF",
      short: "Cocoa cupcake, whipped ganache swirl, a cherry on top.",
      desc: "Moist cocoa cupcakes piped high with whipped milk-chocolate ganache and topped with a cherry.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 330,
      art: { kind: "cupcakes", liner: "#3B1C10", cake: "#5A2C17", frost: "#8E5A3C", topper: "cherry" } }),
    P({ id: "d07", name: "Red Velvet Cupcakes", cat: "petits", sub: "Cupcakes", price: 270, old: 0, rating: 4.8, reviews: 143, badge: "", sizes: ["Box of 3", "Box of 6", "Box of 12"], sizeX: [1, 1.9, 3.6], tone: "#2FC79A",
      short: "Red velvet, cream-cheese swirl, sprinkles.",
      desc: "Buttermilk red velvet cupcakes with a tall cream-cheese frosting swirl and red velvet crumbs.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 310,
      art: { kind: "cupcakes", liner: "#C22A3A", cake: "#9E1B2B", frost: "#FBF1EA", topper: "raspberry", sprinkles: ["#9E1B2B", "#F7C6D3", "#FFFFFF"] } }),
    P({ id: "d08", name: "New York Cheesecake Slice", cat: "petits", sub: "Slices", price: 155, old: 0, rating: 4.9, reviews: 389, badge: "Best seller", tone: "#9B7BFF",
      short: "Baked vanilla cheesecake, graham crust, strawberry glaze.",
      desc: "Dense, creamy baked New York cheesecake on a graham-cracker crust, topped with a glossy strawberry glaze.",
      allergens: ["Gluten", "Eggs", "Milk"], kcal: 410,
      art: { kind: "slice", top: "#FBEFD9", sauce: "#C4142F", layers: [{ c: "#C4142F", h: 0.08, t: "jelly" }, { c: "#FBEFD9", h: 0.72, t: "cream" }, { c: "#C99A5E", h: 0.2, t: "crumb" }], toppings: [{ t: "strawberry", s: 1.3, pos: [[395, 262]] }, { t: "leaf", s: 1, pos: [[422, 262]] }] } }),
    P({ id: "d09", name: "Lotus Cheesecake Slice", cat: "petits", sub: "Slices", price: 160, old: 0, rating: 4.8, reviews: 276, badge: "", tone: "#FF4F81",
      short: "Biscoff base, baked cheesecake, Lotus spread.",
      desc: "Baked cheesecake on a Biscoff base, covered with Lotus spread and a whole biscuit.",
      allergens: ["Gluten", "Eggs", "Milk", "Soy"], kcal: 430,
      art: { kind: "slice", top: "#B5672C", sauce: "#B5672C", layers: [{ c: "#B5672C", h: 0.08, t: "jelly" }, { c: "#FBF1DF", h: 0.72, t: "cream" }, { c: "#B9763C", h: 0.2, t: "crumb" }], toppings: [{ t: "rosette", c: "#FAEEDD", s: 1.2, pos: [[370, 270]] }, { t: "lotus", s: 1.1, pos: [[420, 262]] }] } }),
    P({ id: "d10", name: "Opera Slice", cat: "petits", sub: "Slices", price: 165, old: 0, rating: 4.7, reviews: 84, badge: "", tone: "#FFB21E",
      short: "Almond joconde, coffee buttercream, ganache, gold.",
      desc: "Thin layers of almond joconde soaked in coffee syrup, coffee buttercream and dark ganache under a mirror glaze.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts", "Soy"], kcal: 390,
      art: { kind: "slice", top: "#2A120A", layers: [{ c: "#2A120A", h: 0.12, t: "jelly" }, { c: "#B98A5E", h: 0.16, t: "sponge" }, { c: "#7A4C2E", h: 0.12, t: "cream" }, { c: "#B98A5E", h: 0.16, t: "sponge" }, { c: "#3B1C10", h: 0.12, t: "cream" }, { c: "#B98A5E", h: 0.16, t: "sponge" }, { c: "#7A4C2E", h: 0.12, t: "cream" }], toppings: [{ t: "gold", s: 2, pos: [[360, 278], [410, 268]] }] } }),
    P({ id: "d11", name: "Fudge Brownies", cat: "petits", sub: "Slices", price: 220, old: 260, rating: 4.8, reviews: 333, badge: "Sale", sizes: ["Box of 4", "Box of 9", "Box of 16"], sizeX: [1, 2.1, 3.6], tone: "#FF7A3D",
      short: "Crackly top, molten middle, toasted walnuts.",
      desc: "Ultra-fudgy brownies with a shiny crackle top, made with 64% chocolate and toasted walnuts.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts"], kcal: 290,
      art: { kind: "brownies", color: "#4A2514", nuts: "#C9A36A", topping: "rosette", toppingC: "#F7EBDD" } }),

    /* ---------------- GIFTS ---------------- */
    P({ id: "g01", name: "Celebration Gift Box", cat: "gifts", sub: "Gift boxes", price: 1450, old: 0, rating: 5.0, reviews: 64, badge: "New", tone: "#2FC79A",
      short: "Macarons, cookies, two jars and a handwritten card.",
      desc: "Our best-loved treats in one ribboned box: 6 macarons, 6 cookies, a Tiramisu jar, a Lotus Cheesecake jar and a card we'll write for you.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts", "Soy"], kcal: 0,
      art: { kind: "box", color: "#F6ECE2", ribbon: "#C22A3A", side: "macarons" } }),
    P({ id: "g02", name: "Chocolate Lover's Box", cat: "gifts", sub: "Gift boxes", price: 1250, old: 0, rating: 4.9, reviews: 51, badge: "", tone: "#FFB21E",
      short: "Brownies, double-chocolate cookies, truffles, ganache tartlets.",
      desc: "For the chocoholic: fudge brownies, double dark cookies, a box of gianduja truffles and two ganache tartlets.",
      allergens: ["Gluten", "Eggs", "Milk", "Tree nuts", "Soy"], kcal: 0,
      art: { kind: "box", color: "#3B1C10", ribbon: "#C9A36A" } }),
    P({ id: "g03", name: "Ramadan Maamoul Box", cat: "gifts", sub: "Gift boxes", price: 980, old: 0, rating: 4.9, reviews: 77, badge: "Limited", tone: "#FF4F81",
      short: "Date, pistachio and walnut maamoul with ghorayeba.",
      desc: "A festive box of date, pistachio and walnut maamoul with melt-away ghorayeba, wrapped in our gold ribbon.",
      allergens: ["Gluten", "Milk", "Tree nuts"], kcal: 0,
      art: { kind: "box", color: "#2F4A3A", ribbon: "#C9A36A" } })
  ];

  /* gentle defaults */
  PRODUCTS.forEach(function (p) {
    p.img = "img/products/" + p.id + ".jpg";
      p.cutout = "img/cutouts/" + p.id + ".webp";
      p.cleanCut = true; // every cut-out is lifted with Vision now (tools/lift-subject.swift)
    if (p.art) p.art.id = p.id;
    var layers = p.art && p.art.layers;
    p.layers = layers ? layers.map(function (l) { return l.name; }).filter(function (n, i, a) { return n && a.indexOf(n) === i; }) : [];
  });

  /* cut-outs that sit cleanly on any colour (white-on-white items keep a small halo) */
  var POP = { strawberry: "#FF4F81", mango: "#FFB21E", mint: "#2FC79A", sky: "#4DA8FF", lilac: "#9B7BFF", tangerine: "#FF7A3D" };

  /* generated photography: hero scenes on bright sets, promo scenes, and brand/story shots */
  var BANNERS = [
    { src: "img/banners/hero-1.jpg", kind: "hero", tone: POP.strawberry, link: "shop.html?cat=cakes", alt: "Chocolate drip and pistachio rose cakes with dessert jars on pink plinths", title: "Cakes that steal the table.", text: "Layered, dripped and finished by hand. Add a message and we’ll pipe it on." },
    { src: "img/banners/hero-2.jpg", kind: "hero", tone: POP.mango, link: "shop.html?cat=jars", alt: "Layered dessert jars on yellow plinths with mango and berries", title: "Layers you can see.", text: "Eight dessert jars, sealed fresh every morning. From EGP 165." },
    { src: "img/banners/hero-3.jpg", kind: "hero", tone: POP.mint, link: "shop.html?cat=biscuits", alt: "Stacks of cookies, linzer hearts and macarons on mint plinths", title: "Baked this morning.", text: "Cookies, sablés and maamoul, boxed warm and on their way." },
    { src: "img/banners/promo-gifts.jpg", kind: "promo", tone: POP.lilac, link: "shop.html?cat=gifts", alt: "A pastel gift box overflowing with macarons and cookies", title: "Gift boxes", text: "Ribboned, with a card we write for you." },
    { src: "img/banners/promo-birthday.jpg", kind: "promo", tone: POP.sky, link: "product.html?id=c09", alt: "A confetti birthday cake with candles and cupcakes on blue", title: "Birthday cakes", text: "Your message, piped in chocolate." }
  ];
  var BRAND_IMAGES = ["img/brand/brand-kitchen.jpg", "img/brand/brand-shop.jpg", "img/brand/brand-ingredients.jpg"];

  var BRANCHES = {
    Cairo: {
      Zamalek: [{ name: "Torta — Zamalek", addr: "26th of July St., Building 14", hours: "8 AM – 12 AM" }],
      "New Cairo": [{ name: "Torta — Fifth Settlement", addr: "90th Street North, Point 90 Mall", hours: "9 AM – 1 AM" }, { name: "Torta — Rehab", addr: "Rehab Mall 2, Ground floor", hours: "10 AM – 12 AM" }],
      Maadi: [{ name: "Torta — Maadi", addr: "Road 9, Building 30", hours: "8 AM – 12 AM" }]
    },
    Giza: { "Sheikh Zayed": [{ name: "Torta — Arkan", addr: "Arkan Plaza, Building 3", hours: "9 AM – 1 AM" }] }
  };

  var REVIEWS = [
    { name: "Salma R.", text: "The Midnight Fudge is unreal. Ordered for my mum's birthday and the whole family asked where it was from.", rating: 5, product: "c01" },
    { name: "Karim A.", text: "Lotus cheesecake jar is my weekly treat. Fresh, not too sweet, and the jar is lovely to keep.", rating: 5, product: "j02" },
    { name: "Mariam H.", text: "Scheduled delivery for 8 PM and it arrived at 7:55 with the message piped perfectly.", rating: 5, product: "c09" },
    { name: "Youssef T.", text: "Pistachio Rose looks like art and tastes even better. Worth every pound.", rating: 5, product: "c03" },
    { name: "Nadine S.", text: "The cookie box arrived still warm. The brown butter one is dangerous.", rating: 4, product: "b01" }
  ];

  var api = { CONFIG: CONFIG, PROMO_CODES: PROMO_CODES, CATEGORIES: CATEGORIES, PRODUCTS: PRODUCTS, BRANCHES: BRANCHES, REVIEWS: REVIEWS, BANNERS: BANNERS, BRAND_IMAGES: BRAND_IMAGES, POP: POP };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TortaData = api;
})(typeof window !== "undefined" ? window : this);
