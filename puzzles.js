// Rows: x, y, direction, solution, clue. Coordinates start at zero.
const puzzles = {
  Ahri: [
    [5, 0, "Down", "VASTAYA", "The magical people to whom Xayah and Rakan belong."],
    [1, 1, "Across", "KARMA", "The living embodiment of an ancient Ionian soul."],
    [0, 2, "Down", "ESSENCE", "What a nine-tailed hunter draws from her prey."],
    [9, 2, "Down", "MEMORY", "A glimpse of someone’s past, stolen with their soul."],
    [0, 3, "Across", "SPIRIT", "The realm beyond the physical world, patrolled by Shen."],
    [2, 3, "Down", "IONIA", "The First Lands, home to the Kinkou Order."],
    [5, 5, "Across", "YASUO", "The wandering swordsman who sailed with a fox mage to Bilgewater."],
    [0, 7, "Across", "CHARM", "A heart-shaped spell that makes a foe walk toward its caster."]
  ],
  Lucian: [
    [5, 0, "Down", "PISTOLS", "A Sentinel fires two of these relic weapons."],
    [9, 0, "Down", "WRAITH", "A ghostly quarry for a Sentinel of Light."],
    [5, 2, "Across", "SENNA", "The Sentinel who escaped a spectral lantern."],
    [2, 3, "Across", "MIST", "The Black ___ that spreads from the Shadow Isles."],
    [3, 3, "Down", "ISOLDE", "The seamstress whose death drove the Ruined King mad."],
    [1, 5, "Down", "LIGHT", "The Sentinels wield this against the Black Mist."],
    [1, 6, "Across", "ISLES", "The Blessed ___ became the Shadow ___."],
    [0, 8, "Across", "THRESH", "The Chain Warden who imprisoned a Sentinel’s wife."]
  ],
  Lux: [
    [4, 0, "Down", "GAREN", "The Might of Demacia and a protective older brother."],
    [1, 1, "Across", "SYLAS", "The imprisoned mage who befriended a Crownguard."],
    [6, 2, "Down", "MAGIC", "The power Demacia’s mageseekers hunted."],
    [8, 2, "Down", "LIGHT", "The power a young Crownguard secretly bends."],
    [3, 3, "Across", "DEMACIA", "A kingdom whose white walls hide a deep fear of magic."],
    [2, 5, "Down", "FEAR", "The emotion that drove Demacia’s persecution of mages."],
    [1, 6, "Across", "PETRICITE", "The pale material used to build Demacia’s magic-absorbing colossus."],
    [0, 8, "Across", "JARVAN", "The first name shared by four Demacian kings."]
  ],
  Vayne: [
    [2, 0, "Down", "NIGHT", "The first word of a vengeful hunter’s title."],
    [1, 1, "Across", "SILVER", "The metal in the Night Hunter’s signature bolts."],
    [0, 2, "Down", "DEMACIA", "The homeland of both the Night Hunter and the Crownguards."],
    [2, 3, "Across", "HUNTER", "The Night ___, a title earned stalking monsters."],
    [5, 3, "Down", "TUMBLE", "The Night Hunter’s acrobatic dodge."],
    [9, 4, "Down", "DEMON", "The kind of creature that killed a young hunter’s parents."],
    [0, 6, "Across", "CROSSBOW", "The Night Hunter’s weapon of choice."],
    [3, 8, "Across", "EVELYNN", "The demon who torments victims after luring them close."]
  ],
  Ashe: [
    [0, 0, "Across", "ARROW", "The projectile in Enchanted Crystal ___."],
    [0, 0, "Down", "AVAROSA", "The legendary sister whose followers formed the Avarosan tribe."],
    [7, 0, "Down", "FRELJORD", "The frozen northern land of the three sisters."],
    [9, 0, "Down", "SEJUANI", "The Winter’s Claw leader who rides Bristle."],
    [6, 1, "Across", "TRUE", "The kind of ice that never melts."],
    [3, 3, "Down", "ANIVIA", "The Cryophoenix who watches over the frozen north."],
    [0, 4, "Across", "ORNN", "The ram demigod of the forge."],
    [3, 5, "Across", "ICEBORN", "Those able to wield True Ice without freezing."]
  ],
  Taliyah: [
    [2, 0, "Across", "SAND", "What the emperor’s soldiers are made of."],
    [3, 0, "Down", "AZIR", "The emperor reborn with a falcon’s head."],
    [0, 1, "Down", "YASUO", "The master of wind who taught a young stoneweaver."],
    [6, 1, "Across", "WALL", "The long ridge raised by Weaver’s ___."],
    [6, 1, "Down", "WEAVER", "A nomad who shapes rock like cloth is called the Stone___."],
    [0, 3, "Across", "SHURIMA", "The desert empire ruled by the ascended Azir."],
    [8, 4, "Down", "STONE", "The material a young Shuriman weaver commands."],
    [3, 5, "Across", "DESERT", "The sandy landscape traversed by Shuriman nomads."]
  ],
  Thresh: [
    [7, 0, "Down", "LUCIAN", "The Sentinel who hunted his wife’s captor."],
    [5, 1, "Across", "SOULS", "What a spectral jailer collects from the dead."],
    [5, 1, "Down", "SENNA", "A markswoman who escaped her spectral prison."],
    [9, 1, "Down", "SHADOW", "The ___ Isles, once called the Blessed Isles."],
    [1, 2, "Down", "LANTERN", "The prison that held countless souls, including Senna’s."],
    [0, 3, "Across", "WARDEN", "A spectral jailer is known as the Chain ___."],
    [3, 5, "Across", "CHAIN", "The first word in the Warden’s title."],
    [4, 5, "Down", "HOOK", "The curved end of a warden’s chain."]
  ],
  Braum: [
    [1, 0, "Down", "WINTER", "The season in the name of a shield bearer’s icy Bite."],
    [4, 0, "Down", "VAULT", "A treasure chamber whose door became a hero’s shield."],
    [3, 1, "Across", "OAKS", "Trees a mighty hero was said to fell in a single night."],
    [6, 1, "Down", "SHIELD", "What a mighty Freljordian made of a vault door."],
    [8, 1, "Down", "FRELJORD", "The frozen homeland of the poros."],
    [6, 3, "Across", "ICE", "True ___ is deadly to ordinary mortals."],
    [0, 4, "Across", "HEART", "The ___ of the Freljord, a hero known for kindness."],
    [6, 6, "Across", "DOOR", "An enchanted vault’s entrance, now carried as a shield."]
  ],
};
