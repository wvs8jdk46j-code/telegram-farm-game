import React, { useEffect, useMemo, useState } from "react";

const ASSET = "/assets/";
const STORAGE_KEY = "fermix_final_mvp_v1";

const screens = {
  splash: "splash.png",
  farm: "home.png",
  animals: "animals.png",
  chicken: "chicken.png",
  cow: "cow.png",
  pig: "pig.png",
  sheep: "sheep.png",
  fields: "fields.png",
  market: "market.png",
  bank: "bank.png",
  tasks: "tasks.png",
  profile: "profile.png",
};

const animalCfg = {
  chicken: { name: "Курятник", emoji: "🐔", product: "eggs", productName: "яиц", price: 120, upgrade: 700, cycle: 60_000, amount: 6 },
  cow: { name: "Коровник", emoji: "🐮", product: "milk", productName: "молока", price: 420, upgrade: 1200, cycle: 90_000, amount: 4 },
  pig: { name: "Свинарник", emoji: "🐷", product: "meat", productName: "мяса", price: 520, upgrade: 1500, cycle: 120_000, amount: 3 },
  sheep: { name: "Овчарня", emoji: "🐑", product: "wool", productName: "шерсти", price: 650, upgrade: 1700, cycle: 120_000, amount: 3 },
};

const cropCfg = {
  wheat: { name: "Пшеница", emoji: "🌾", cycle: 45_000, amount: 18, price: 3 },
  corn: { name: "Кукуруза", emoji: "🌽", cycle: 60_000, amount: 12, price: 5 },
  carrot: { name: "Морковь", emoji: "🥕", cycle: 75_000, amount: 14, price: 4 },
  tomato: { name: "Томаты", emoji: "🍅", cycle: 90_000, amount: 10, price: 6 },
};

const sellPrices = {
  eggs: 7,
  milk: 12,
  meat: 22,
  wool: 20,
  wheat: 3,
  corn: 5,
  carrot: 4,
  tomato: 6,
  cheese: 55,
};

const productNames = {
  eggs: "яиц",
  milk: "молока",
  meat: "мяса",
  wool: "шерсти",
  wheat: "пшеницы",
  corn: "кукурузы",
  carrot: "моркови",
  tomato: "томатов",
  cheese: "сыра",
};

const t0 = Date.now();
const defaultGame = {
  screen: "splash",
  selectedAnimal: "chicken",
  coins: 1250,
  ton: 25.6,
  energy: 92,
  level: 1,
  xp: 0,
  bonusDay: "",
  resources: {
    eggs: 0,
    milk: 0,
    meat: 0,
    wool: 0,
    wheat: 20,
    corn: 10,
    carrot: 10,
    tomato: 8,
    cheese: 0,
  },
  animals: {
    chicken: { count: 1, level: 1, last: t0 - 65_000 },
    cow: { count: 1, level: 1, last: t0 - 45_000 },
    pig: { count: 1, level: 1, last: t0 - 45_000 },
    sheep: { count: 1, level: 1, last: t0 - 45_000 },
  },
  crops: {
    wheat: { level: 1, last: t0 - 60_000 },
    corn: { level: 1, last: t0 - 60_000 },
    carrot: { level: 1, last: t0 - 60_000 },
    tomato: { level: 1, last: t0 - 60_000 },
  },
  stats: {
    animalProducts: 0,
    crops: 0,
    sold: 0,
    bought: 0,
    upgrades: 0,
  },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeGame(saved) {
  const base = clone(defaultGame);
  if (!saved || typeof saved !== "object") return base;
  const next = { ...base, ...saved };
  next.resources = { ...base.resources, ...(saved.resources || {}) };
  next.animals = { ...base.animals, ...(saved.animals || {}) };
  next.crops = { ...base.crops, ...(saved.crops || {}) };
  next.stats = { ...base.stats, ...(saved.stats || {}) };
  Object.keys(animalCfg).forEach((key) => {
    next.animals[key] = { ...base.animals[key], ...(saved.animals?.[key] || {}) };
  });
  Object.keys(cropCfg).forEach((key) => {
    next.crops[key] = { ...base.crops[key], ...(saved.crops?.[key] || {}) };
  });
  return next;
}

function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? mergeGame(JSON.parse(raw)) : clone(defaultGame);
  } catch {
    return clone(defaultGame);
  }
}

function saveGame(game) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch {}
}

function addXp(g, xp) {
  const next = clone(g);
  next.xp += xp;
  while (next.xp >= next.level * 100) {
    next.xp -= next.level * 100;
    next.level += 1;
    next.energy = Math.min(100, next.energy + 8);
  }
  return next;
}

function fmt(value, digits = 0) {
  return new Intl.NumberFormat("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

function animalCapacity(animal) {
  return 4 + (animal.level - 1) * 2;
}

function readyAnimal(type, animal, now) {
  const cfg = animalCfg[type];
  const cycles = Math.floor(Math.max(0, now - animal.last) / cfg.cycle);
  return cycles * animal.count * cfg.amount;
}

function readyCrop(type, crop, now) {
  const cfg = cropCfg[type];
  const cycles = Math.floor(Math.max(0, now - crop.last) / cfg.cycle);
  return cycles * crop.level * cfg.amount;
}

function runSelfTests() {
  const t = 1_000_000;
  console.assert(animalCapacity({ level: 1 }) === 4, "animal capacity level 1 should be 4");
  console.assert(animalCapacity({ level: 2 }) === 6, "animal capacity level 2 should be 6");
  console.assert(readyAnimal("chicken", { count: 2, last: t - 60_000 }, t) === 12, "two chickens should produce 12 eggs");
  console.assert(readyCrop("wheat", { level: 1, last: t - 45_000 }, t) === 18, "wheat one cycle should produce 18");
  console.assert(addXp({ ...clone(defaultGame), xp: 95, level: 1 }, 10).level === 2, "XP should level up");
}
runSelfTests();

function OverlayButton({ zone, onClick, label }) {
  const [x, y, w, h] = zone;
  return (
    <button
      type="button"
      aria-label={label || "button"}
      className="zone"
      onClick={onClick}
      style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
    />
  );
}

function Toast({ text }) {
  return text ? <div className="toast">{text}</div> : null;
}

function HudOverlay({ game }) {
  return (
    <div className="hudOverlay" aria-hidden="true">
      <div className="coinText">{fmt(game.coins)}</div>
      <div className="tonText">{fmt(game.ton, 2)}</div>
      <div className="energyText">{game.energy}/100</div>
    </div>
  );
}

function GameScreen({ game, img, children, showHud = true }) {
  return (
    <div className="screenWrap">
      <img src={ASSET + img} alt="Fermix screen" className="screenImage" draggable="false" />
      {showHud && <HudOverlay game={game} />}
      {children}
    </div>
  );
}

function Popup({ popup, closePopup, confirm }) {
  if (!popup) return null;
  return (
    <div className="modalShade" onClick={closePopup}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modalClose" onClick={closePopup}>×</button>
        <div className="modalIcon">{popup.icon || "🎁"}</div>
        <h2>{popup.title}</h2>
        <p>{popup.text}</p>
        <button className="modalButton" onClick={confirm || closePopup}>{popup.button || "Забрать"}</button>
      </div>
    </div>
  );
}

export default function App() {
  const [game, setGame] = useState(loadGame);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState("");
  const [popup, setPopup] = useState(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => saveGame(game), [game]);

  useEffect(() => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
  }, []);

  const showToast = (text) => {
    setToast(text);
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => setToast(""), 1800);
  };

  const setScreen = (screen) => setGame((g) => ({ ...g, screen }));

  const claimBonus = () => {
    const day = new Date().toDateString();
    if (game.bonusDay === day) {
      setPopup({ title: "Бонус уже получен", icon: "🎁", text: "Завтра будет новая награда.", button: "Ок" });
      return;
    }
    setGame((g) => ({ ...g, coins: g.coins + 200, bonusDay: day }));
    setPopup({ title: "Бонус получен!", icon: "🎁", text: "+200 монет добавлены на баланс.", button: "Отлично" });
  };

  const goAnimal = (type) => {
    setGame((g) => ({ ...g, selectedAnimal: type, screen: type }));
  };

  const collectAnimal = () => {
    const type = game.selectedAnimal;
    const cfg = animalCfg[type];
    const animal = game.animals[type];
    const amount = readyAnimal(type, animal, now);
    if (amount <= 0) return showToast("Продукция ещё не готова");

    setGame((g) => {
      const n = clone(g);
      n.resources[cfg.product] += amount;
      n.animals[type].last = now;
      n.stats.animalProducts += amount;
      return addXp(n, 10);
    });
    showToast(`Собрано ${amount} ${cfg.productName}`);
  };

  const buyAnimal = () => {
    const type = game.selectedAnimal;
    const cfg = animalCfg[type];
    const animal = game.animals[type];
    const cap = animalCapacity(animal);
    const price = cfg.price * Math.max(1, animal.count);
    if (animal.count >= cap) return showToast("Все места заняты — улучши постройку");
    if (game.coins < price) return setPopup({ title: "Недостаточно монет", icon: "🪙", text: `Нужно ${fmt(price)} монет.`, button: "Ок" });

    setGame((g) => {
      const n = clone(g);
      n.coins -= price;
      n.animals[type].count += 1;
      n.stats.bought += 1;
      return addXp(n, 8);
    });
    showToast(`${cfg.emoji} куплено`);
  };

  const upgradeAnimal = () => {
    const type = game.selectedAnimal;
    const cfg = animalCfg[type];
    const animal = game.animals[type];
    const price = cfg.upgrade * animal.level;
    if (game.coins < price) return setPopup({ title: "Недостаточно монет", icon: "🪙", text: `Нужно ${fmt(price)} монет для улучшения.`, button: "Ок" });

    setGame((g) => {
      const n = clone(g);
      n.coins -= price;
      n.animals[type].level += 1;
      n.stats.upgrades += 1;
      return addXp(n, 14);
    });
    setPopup({ title: "Улучшение успешно!", icon: "⭐", text: `${cfg.name}: вместимость увеличена.`, button: "Отлично" });
  };

  const collectCrop = (type) => {
    const cfg = cropCfg[type];
    const crop = game.crops[type];
    const amount = readyCrop(type, crop, now);
    if (amount <= 0) return showToast("Урожай ещё растёт");

    setGame((g) => {
      const n = clone(g);
      n.resources[type] += amount;
      n.crops[type].last = now;
      n.stats.crops += amount;
      return addXp(n, 7);
    });
    showToast(`Собрано ${amount}: ${cfg.name}`);
  };

  const sellProduct = (key) => {
    const count = game.resources[key] || 0;
    if (count <= 0) return showToast("Нет товара на складе");
    const earned = count * sellPrices[key];
    setGame((g) => {
      const n = clone(g);
      n.resources[key] = 0;
      n.coins += earned;
      n.stats.sold += count;
      return addXp(n, 6);
    });
    showToast(`Продано ${count} ${productNames[key]}, +${fmt(earned)} монет`);
  };

  const makeCheese = () => {
    if (game.resources.milk < 10) return showToast("Нужно 10 молока");
    setGame((g) => {
      const n = clone(g);
      n.resources.milk -= 10;
      n.resources.cheese += 1;
      return addXp(n, 5);
    });
    showToast("Сыр произведён");
  };

  const exchangeTon = () => {
    if (game.coins < 1000) return showToast("Нужно минимум 1000 монет");
    setGame((g) => ({ ...g, coins: g.coins - 1000, ton: Number((g.ton + 0.1).toFixed(2)) }));
    showToast("1000 монет → 0.10 TON");
  };

  const withdraw = () => {
    setPopup({ title: "Вывод TON", icon: "🔻", text: "Вывод будет подключён после backend и TON Connect.", button: "Понятно" });
  };

  const claimTask = (kind) => {
    const map = {
      animalProducts: [10, 120, "Собери 10 продукции"],
      crops: [50, 160, "Собери 50 урожая"],
      sold: [5, 100, "Продай 5 товаров"],
      bought: [2, 220, "Купи 2 животных"],
      upgrades: [1, 300, "Улучши постройку"],
    };
    const [target, reward, title] = map[kind];
    if (game.stats[kind] < target) return showToast("Задание ещё не выполнено");
    setGame((g) => {
      const n = clone(g);
      n.coins += reward;
      n.stats[kind] = 0;
      return addXp(n, 12);
    });
    setPopup({ title: "Награда получена!", icon: "🎁", text: `${title}: +${reward} монет`, button: "Забрать" });
  };

  const resetProgress = () => {
    localStorage.removeItem(STORAGE_KEY);
    setGame(clone(defaultGame));
    showToast("Прогресс сброшен");
  };

  const navZones = (
    <>
      <OverlayButton zone={[0, 88, 20, 12]} onClick={() => setScreen("farm")} label="Ферма" />
      <OverlayButton zone={[20, 88, 20, 12]} onClick={() => setScreen("animals")} label="Животные" />
      <OverlayButton zone={[40, 88, 20, 12]} onClick={() => setScreen("fields")} label="Поля" />
      <OverlayButton zone={[60, 88, 20, 12]} onClick={() => setScreen("market")} label="Рынок" />
      <OverlayButton zone={[80, 88, 20, 12]} onClick={() => setScreen("bank")} label="Банк" />
    </>
  );

  const commonTop = (
    <>
      <OverlayButton zone={[0, 0, 16, 12]} onClick={() => setScreen("profile")} label="Профиль" />
    </>
  );

  const view = useMemo(() => {
    if (game.screen === "splash") {
      return (
        <GameScreen game={game} img={screens.splash} showHud={false}>
          <OverlayButton zone={[22, 79, 56, 12]} onClick={() => setScreen("farm")} label="Играть" />
        </GameScreen>
      );
    }

    if (game.screen === "farm") {
      return (
        <GameScreen game={game} img={screens.farm}>
          {commonTop}
          <OverlayButton zone={[0, 18, 16, 9]} onClick={() => setScreen("tasks")} label="Задания" />
          <OverlayButton zone={[0, 28, 16, 9]} onClick={claimBonus} label="Бонус" />
          <OverlayButton zone={[5, 55, 25, 14]} onClick={() => setScreen("animals")} label="Животные" />
          <OverlayButton zone={[43, 62, 35, 12]} onClick={() => setScreen("fields")} label="Поля" />
          <OverlayButton zone={[45, 75, 33, 10]} onClick={() => setScreen("market")} label="Рынок" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "animals") {
      return (
        <GameScreen game={game} img={screens.animals}>
          {commonTop}
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("farm")} label="Назад" />
          <OverlayButton zone={[4, 24, 44, 25]} onClick={() => goAnimal("chicken")} label="Курятник" />
          <OverlayButton zone={[52, 24, 44, 25]} onClick={() => goAnimal("cow")} label="Коровник" />
          <OverlayButton zone={[4, 52, 44, 25]} onClick={() => goAnimal("pig")} label="Свинарник" />
          <OverlayButton zone={[52, 52, 44, 25]} onClick={() => goAnimal("sheep")} label="Овчарня" />
          {navZones}
        </GameScreen>
      );
    }

    if (["chicken", "cow", "pig", "sheep"].includes(game.screen)) {
      return (
        <GameScreen game={game} img={screens[game.screen]}>
          {commonTop}
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("animals")} label="Назад" />
          <OverlayButton zone={[3, 72, 30, 12]} onClick={collectAnimal} label="Собрать" />
          <OverlayButton zone={[35, 72, 30, 12]} onClick={buyAnimal} label="Купить" />
          <OverlayButton zone={[67, 72, 30, 12]} onClick={upgradeAnimal} label="Улучшить" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "fields") {
      return (
        <GameScreen game={game} img={screens.fields}>
          {commonTop}
          <OverlayButton zone={[0, 16, 15, 8]} onClick={() => setScreen("farm")} label="Назад" />
          <OverlayButton zone={[27, 35, 22, 7]} onClick={() => collectCrop("wheat")} label="Собрать пшеницу" />
          <OverlayButton zone={[75, 35, 22, 7]} onClick={() => collectCrop("corn")} label="Собрать кукурузу" />
          <OverlayButton zone={[27, 54, 22, 7]} onClick={() => collectCrop("carrot")} label="Собрать морковь" />
          <OverlayButton zone={[75, 54, 22, 7]} onClick={() => collectCrop("tomato")} label="Собрать томаты" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "market") {
      const sellZones = [
        ["eggs", 6, 43], ["milk", 25, 43], ["meat", 43, 43], ["wool", 62, 43], ["wheat", 81, 43],
        ["corn", 6, 64], ["carrot", 25, 64], ["tomato", 45, 64], ["cheese", 65, 64],
      ];
      return (
        <GameScreen game={game} img={screens.market}>
          {commonTop}
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("farm")} label="Назад" />
          {sellZones.map(([key, x, y]) => <OverlayButton key={key} zone={[x, y, 14, 5]} onClick={() => sellProduct(key)} label={`Продать ${key}`} />)}
          <OverlayButton zone={[75, 78, 23, 6]} onClick={makeCheese} label="Переработать" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "bank") {
      return (
        <GameScreen game={game} img={screens.bank}>
          {commonTop}
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("farm")} label="Назад" />
          <OverlayButton zone={[29, 56, 40, 6]} onClick={exchangeTon} label="Обменять" />
          <OverlayButton zone={[28, 75, 40, 6]} onClick={withdraw} label="Вывести" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "tasks") {
      return (
        <GameScreen game={game} img={screens.tasks}>
          {commonTop}
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("farm")} label="Назад" />
          <OverlayButton zone={[70, 32, 25, 7]} onClick={() => claimTask("animalProducts")} label="Забрать продукцию" />
          <OverlayButton zone={[70, 45, 25, 7]} onClick={() => claimTask("crops")} label="Забрать урожай" />
          <OverlayButton zone={[70, 57, 25, 7]} onClick={() => claimTask("sold")} label="Забрать продажу" />
          <OverlayButton zone={[70, 69, 25, 7]} onClick={() => claimTask("bought")} label="Забрать животных" />
          <OverlayButton zone={[70, 81, 25, 6]} onClick={() => claimTask("upgrades")} label="Забрать улучшение" />
          {navZones}
        </GameScreen>
      );
    }

    if (game.screen === "profile") {
      return (
        <GameScreen game={game} img={screens.profile}>
          <OverlayButton zone={[0, 10, 15, 10]} onClick={() => setScreen("farm")} label="Назад" />
          <OverlayButton zone={[40, 82, 20, 7]} onClick={resetProgress} label="Сбросить прогресс" />
          {navZones}
        </GameScreen>
      );
    }

    return null;
  }, [game, now]);

  return (
    <div className="app">
      <div className="phone">
        {view}
        <Toast text={toast} />
        <Popup popup={popup} closePopup={() => setPopup(null)} />
      </div>
    </div>
  );
}
