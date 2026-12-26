// Hand-written list of landmarks, resources and sites.
// Only names and one-line facts live here. Coordinates are resolved from open data:
//   w: = Slovak Wikipedia article,  m: = municipality (Wikidata),  c: = OSM castle,  x: = the lat/lon given in the row
export const LANDMARKS = [
  // UNESCO World Heritage
  ['unesco', 'w:Spišský hrad', 'Spišský hrad', 'Spiš Castle', 'Zrúcanina na viac než 4 hektároch, jeden z najväčších hradných areálov v strednej Európe.', 'Ruins covering more than 4 hectares, one of the largest castle complexes in Central Europe.'],
  ['unesco', 'w:Banská Štiavnica', 'Banská Štiavnica', 'Banská Štiavnica', 'Banícke mesto v kaldere pravekého stratovulkánu, s baníckou akadémiou založenou v 18. storočí.', 'Mining town in the caldera of an ancient stratovolcano, home of a mining academy founded in the 18th century.'],
  ['unesco', 'w:Vlkolínec', 'Vlkolínec', 'Vlkolínec', 'Zachovaná horská dedina s radovou zrubovou zástavbou, súčasť Ružomberka.', 'A preserved mountain village of log houses, part of Ružomberok.'],
  ['unesco', 'w:Bardejov', 'Bardejov', 'Bardejov', 'Opevnené stredoveké mesto s Bazilikou svätého Egídia.', 'Fortified medieval town with the Basilica of St Giles.'],
  ['unesco', 'w:Bazilika svätého Jakuba (Levoča)', 'Levoča', 'Levoča', 'Oltár Majstra Pavla meria vyše 18 metrov a je najvyšším dreveným gotickým oltárom na svete.', 'The altar by Master Paul is over 18 metres tall, the tallest wooden Gothic altar in the world.'],
  ['unesco', 'w:Domica', 'Jaskyňa Domica', 'Domica Cave', 'Súčasť cezhraničného systému Domica – Baradla v Slovenskom krase.', 'Part of the cross-border Domica–Baradla system in the Slovak Karst.'],
  ['unesco', 'w:Dobšinská ľadová jaskyňa', 'Dobšinská ľadová jaskyňa', 'Dobšiná Ice Cave', 'Najväčšia zaľadnená jaskyňa na Slovensku, objavená v roku 1870.', 'The largest ice cave in Slovakia, discovered in 1870.'],
  ['unesco', 'w:Ochtinská aragonitová jaskyňa', 'Ochtinská aragonitová jaskyňa', 'Ochtiná Aragonite Cave', 'Vzácna aragonitová výzdoba, objavená náhodne v roku 1954 pri geologickom prieskume.', 'Rare aragonite formations, found by chance in 1954 during geological survey work.'],
  ['unesco', 'x:Kremenec', 'Bukové pralesy Polonín', 'Primeval Beech Forests', 'Stužica pod Kremencom, kde sa stretáva Slovensko, Poľsko a Ukrajina.', 'Stužica forest below Kremenec, where Slovakia, Poland and Ukraine meet.', 49.085, 22.555],
  ['unesco', 'w:Gerulata', 'Gerulata', 'Gerulata', 'Rímsky vojenský tábor na dunajskej hranici ríše, dnes v Rusovciach.', 'Roman military camp on the Danube frontier of the empire, today in Rusovce.'],
  ['church', 'w:Hervartov', 'Drevený kostol v Hervartove', 'Hervartov Wooden Church', 'Rímskokatolícky gotický drevený kostol svätého Františka z Assisi, UNESCO.', 'Gothic Roman Catholic wooden Church of St Francis of Assisi, UNESCO.'],
  ['church', 'w:Tvrdošín', 'Drevený kostol v Tvrdošíne', 'Tvrdošín Wooden Church', 'Drevený kostol Všetkých svätých z 15. storočia, UNESCO.', 'Wooden Church of All Saints from the 15th century, UNESCO.'],
  ['church', 'm:Kežmarok', 'Artikulárny kostol v Kežmarku', 'Kežmarok Articular Church', 'Evanjelický drevený kostol z roku 1717, UNESCO.', 'Lutheran wooden church from 1717, UNESCO.'],
  ['church', 'w:Leštiny', 'Artikulárny kostol v Leštinách', 'Leštiny Articular Church', 'Evanjelický drevený kostol z konca 17. storočia, UNESCO.', 'Lutheran wooden church from the late 17th century, UNESCO.'],
  ['church', 'w:Hronsek', 'Artikulárny kostol v Hronseku', 'Hronsek Articular Church', 'Evanjelický drevený kostol z roku 1726, UNESCO.', 'Lutheran wooden church from 1726, UNESCO.'],
  ['church', 'w:Bodružal', 'Drevený chrám v Bodružali', 'Bodružal Wooden Church', 'Gréckokatolícky chrám svätého Mikuláša z roku 1658, UNESCO.', 'Greek Catholic Church of St Nicholas from 1658, UNESCO.'],
  ['church', 'w:Ladomirová', 'Drevený chrám v Ladomirovej', 'Ladomirová Wooden Church', 'Gréckokatolícky chrám svätého Michala archanjela z roku 1742, UNESCO.', 'Greek Catholic Church of St Michael the Archangel from 1742, UNESCO.'],
  ['church', 'w:Ruská Bystrá', 'Drevený chrám v Ruskej Bystrej', 'Ruská Bystrá Wooden Church', 'Gréckokatolícky chrám Prenesenia ostatkov svätého Mikuláša, UNESCO.', 'Greek Catholic Church of the Translation of the Relics of St Nicholas, UNESCO.'],
  ['church', 'w:Dóm svätej Alžbety', 'Dóm svätej Alžbety', 'St Elisabeth Cathedral', 'Gotická katedrála v Košiciach, najväčší kostol na Slovensku.', 'Gothic cathedral in Košice, the largest church in Slovakia.'],
  // Castles and manors
  ['castle', 'w:Bratislavský hrad', 'Bratislavský hrad', 'Bratislava Castle', 'Hrad nad Dunajom, dominanta hlavného mesta.', 'Castle above the Danube that dominates the capital.'],
  ['castle', 'w:Devín (hrad)', 'Devín', 'Devín Castle', 'Zrúcanina na brale nad sútokom Dunaja a Moravy.', 'Ruins on a cliff above the confluence of the Danube and the Morava.'],
  ['castle', 'w:Červený Kameň (hrad)', 'Červený Kameň', 'Červený Kameň Castle', 'Fuggerovská pevnosť s rozsiahlymi pivnicami.', 'A Fugger family fortress with vast cellars.'],
  ['castle', 'w:Smolenický zámok', 'Smolenický zámok', 'Smolenice Castle', 'Zámok v Malých Karpatoch, dnes kongresové centrum SAV.', 'Castle in the Little Carpathians, now the congress centre of the Slovak Academy of Sciences.'],
  ['castle', 'w:Trenčiansky hrad', 'Trenčiansky hrad', 'Trenčín Castle', 'Na hradnej skale je rímsky nápis z roku 179.', 'The castle rock carries a Roman inscription from the year 179.'],
  ['castle', 'w:Čachtický hrad', 'Čachtický hrad', 'Čachtice Castle', 'Zrúcanina spojená s Alžbetou Bátoriovou.', 'Ruins linked with Elizabeth Báthory.'],
  ['castle', 'w:Beckov (hrad)', 'Beckov', 'Beckov Castle', 'Zrúcanina na strmom brale nad Považím.', 'Ruins on a steep rock above the Váh valley.'],
  ['castle', 'w:Bojnický zámok', 'Bojnický zámok', 'Bojnice Castle', 'Romantický zámok s jaskyňou priamo pod nádvorím.', 'A romantic castle with a cave right under its courtyard.'],
  ['castle', 'w:Nitriansky hrad', 'Nitriansky hrad', 'Nitra Castle', 'Sídlo nitrianskeho biskupstva, ktorého počiatky siahajú do roku 880.', 'Seat of the Nitra bishopric, which dates back to the year 880.'],
  ['castle', 'w:Strečno (hrad)', 'Strečno', 'Strečno Castle', 'Hrad stráži prielom Váhu Malou Fatrou.', 'It guards the gap the Váh cuts through the Malá Fatra mountains.'],
  ['castle', 'w:Oravský hrad', 'Oravský hrad', 'Orava Castle', 'Nakrúcal sa tu film Upír Nosferatu z roku 1922.', 'A filming location of Nosferatu, released in 1922.'],
  ['castle', 'w:Zvolenský zámok', 'Zvolenský zámok', 'Zvolen Castle', 'Kráľovské sídlo zo 14. storočia, dnes expozícia Slovenskej národnej galérie.', 'A 14th-century royal residence, now used by the Slovak National Gallery.'],
  ['castle', 'w:Ľubovniansky hrad', 'Ľubovniansky hrad', 'Ľubovňa Castle', 'V 17. storočí tu ukryli poľské korunovačné klenoty.', 'The Polish crown jewels were hidden here in the 17th century.'],
  ['castle', 'c:Krásna Hôrka', 'Krásna Hôrka', 'Krásna Hôrka Castle', 'Gemerský hrad, ktorý v roku 2012 vážne poškodil požiar.', 'A Gemer castle badly damaged by fire in 2012.'],
  ['castle', 'm:Betliar', 'Kaštieľ Betliar', 'Betliar Manor', 'Poľovnícky kaštieľ Andrássyovcov s anglickým parkom.', 'Hunting manor of the Andrássy family with an English park.'],
  // Natural wonders
  ['nature', 'w:Gerlachovský štít', 'Gerlachovský štít', 'Gerlachovský štít', 'S výškou 2 655 m najvyšší vrch Slovenska a celých Karpát.', 'At 2,655 m the highest peak in Slovakia and in the whole Carpathians.'],
  ['nature', 'w:Lomnický štít', 'Lomnický štít', 'Lomnický štít', 'Na vrchol vo výške 2 634 m vedie lanovka, stojí tu aj observatórium.', 'A cable car runs to the 2,634 m summit, which also hosts an observatory.'],
  ['nature', 'w:Kriváň (vrch v Tatrách)', 'Kriváň', 'Kriváň', 'Národný symbol Slovenska, vysoký takmer 2 495 m.', 'A national symbol of Slovakia, almost 2,495 m high.'],
  ['nature', 'w:Chopok', 'Chopok', 'Chopok', 'Vrchol Nízkych Tatier (2 024 m) s lyžiarskym strediskom na oboch stranách.', 'A Low Tatras summit (2,024 m) with a ski resort on both sides.'],
  ['nature', 'w:Kráľova hoľa', 'Kráľova hoľa', 'Kráľova hoľa', 'Vrch s vysielačom (1 946 m), v okolí pramenia Hron, Váh, Hnilec i Hornád.', 'A summit with a transmitter (1,946 m). The Hron, Váh, Hnilec and Hornád rise nearby.'],
  ['nature', 'w:Veľký Rozsutec', 'Veľký Rozsutec', 'Veľký Rozsutec', 'Skalnatý symbol Malej Fatry, 1 610 m.', 'The rocky symbol of Malá Fatra, 1,610 m.'],
  ['nature', 'w:Veľký Choč', 'Veľký Choč', 'Veľký Choč', 'Osamelý vrch medzi Liptovom a Oravou, 1 611 m.', 'A solitary peak between Liptov and Orava, 1,611 m.'],
  ['nature', 'w:Poľana (vrch)', 'Poľana', 'Poľana', 'Vyhasnutý stratovulkán a biosférická rezervácia, 1 458 m.', 'An extinct stratovolcano and biosphere reserve, 1,458 m.'],
  ['nature', 'w:Sitno (vrch)', 'Sitno', 'Sitno', 'Najvyšší vrch Štiavnických vrchov, podľa povesti v ňom spia rytieri.', 'Highest of the Štiavnica Mountains. Legend says knights sleep inside it.'],
  ['nature', 'w:Demänovská jaskyňa slobody', 'Demänovská jaskyňa slobody', 'Demänovská Cave of Liberty', 'Súčasť najdlhšieho jaskynného systému na Slovensku.', 'Part of the longest cave system in Slovakia.'],
  ['nature', 'w:Zádielska tiesňava', 'Zádielska tiesňava', 'Zádiel Gorge', 'Hlboký kaňon v Slovenskom krase.', 'A deep canyon in the Slovak Karst.'],
  ['nature', 'w:Suchá Belá', 'Suchá Belá', 'Suchá Belá', 'Roklina s vodopádmi a rebríkmi v Slovenskom raji.', 'A gorge of waterfalls and ladders in the Slovak Paradise.'],
  ['nature', 'w:Herliansky gejzír', 'Herliansky gejzír', 'Herľany Geyser', 'Studený gejzír, ktorý vystrekuje približne raz za deň a pol.', 'A cold-water geyser that erupts roughly every day and a half.'],
  ['nature', 'm:Štrba', 'Štrbské Pleso', 'Štrbské Pleso', 'Ľadovcové jazero vo výške okolo 1 346 m, patrí do katastra obce Štrba.', 'A glacial lake at about 1,346 m, in the territory of Štrba.', 49.1196, 20.0597],
  // Culture and history
  ['culture', 'w:Čičmany', 'Čičmany', 'Čičmany', 'Dedina s bielymi ornamentmi na tmavých zruboch.', 'A village of dark log houses painted with white ornaments.'],
  ['culture', 'w:Slavín (Bratislava)', 'Slavín', 'Slavín', 'Pamätník a cintorín sovietskych vojakov z roku 1945.', 'Memorial and cemetery of Soviet soldiers who fell in 1945.'],
  ['culture', 'm:Brezová pod Bradlom', 'Mohyla na Bradle', 'Bradlo Tomb', 'Mohyla Milana Rastislava Štefánika od Dušana Jurkoviča.', 'Tomb of Milan Rastislav Štefánik, designed by Dušan Jurkovič.'],
  ['culture', 'w:Čiernohronská železnica', 'Čiernohronská železnica', 'Čierny Hron Railway', 'Lesná úzkorozchodná železnica, dnes turistická atrakcia.', 'A narrow-gauge forest railway, now run for visitors.'],
  ['culture', 'w:Múzeum moderného umenia Andyho Warhola', 'Múzeum Andyho Warhola', 'Andy Warhol Museum', 'Múzeum v kraji, odkiaľ pochádzali Warholovi rodičia.', 'A museum in the region Warhol’s parents came from.'],
  ['culture', 'w:Dukliansky priesmyk', 'Dukliansky priesmyk', 'Dukla Pass', 'Miesto ťažkých bojov Karpatsko-duklianskej operácie v roku 1944.', 'Site of heavy fighting in the Battle of the Dukla Pass in 1944.'],
  // Improvements: power, industry, airports
  ['power', 'w:Atómové elektrárne Bohunice', 'Jadrová elektráreň Bohunice', 'Bohunice Nuclear Power Plant', 'V prevádzke sú dva bloky V2.', 'Two V2 units are in operation.'],
  ['power', 'w:Atómová elektráreň Mochovce', 'Jadrová elektráreň Mochovce', 'Mochovce Nuclear Power Plant', 'Tretí blok pribudol v roku 2023, štvrtý dodal prvú elektrinu do siete v októbri 2026.', 'The third unit was added in 2023. The fourth first fed the grid in October 2026.'],
  ['power', 'w:Vodné dielo Gabčíkovo', 'Vodné dielo Gabčíkovo', 'Gabčíkovo Dam', 'Najväčšia vodná elektráreň na Slovensku, 720 MW.', 'The largest hydroelectric plant in Slovakia, 720 MW.'],
  ['factory', 'w:Volkswagen Slovakia', 'Volkswagen Bratislava', 'Volkswagen Bratislava', 'Automobilka v Devínskej Novej Vsi.', 'Car plant in Devínska Nová Ves.'],
  ['factory', 'm:Zavar', 'Stellantis Trnava', 'Stellantis Trnava', 'Automobilka pri Trnave, výrobu začala v roku 2006.', 'Car plant near Trnava, producing since 2006.'],
  ['factory', 'm:Teplička nad Váhom', 'Kia Žilina', 'Kia Žilina', 'Automobilka pri Žiline, výrobu začala v roku 2006.', 'Car plant near Žilina, producing since 2006.'],
  ['factory', 'm:Lužianky', 'Jaguar Land Rover Nitra', 'Jaguar Land Rover Nitra', 'Automobilka pri Nitre, výrobu začala v roku 2018.', 'Car plant near Nitra, producing since 2018.'],
  ['factory', 'w:Slovnaft', 'Slovnaft', 'Slovnaft', 'Rafinéria ropy v Bratislave.', 'Oil refinery in Bratislava.'],
  ['factory', 'm:Veľká Ida', 'U. S. Steel Košice', 'U. S. Steel Košice', 'Najväčšia oceliareň na Slovensku.', 'The largest steelworks in Slovakia.'],
  ['airport', 'w:Letisko Milana Rastislava Štefánika', 'Letisko Bratislava', 'Bratislava Airport', 'Letisko M. R. Štefánika (BTS), najväčšie na Slovensku.', 'M. R. Štefánik Airport (BTS), the largest in Slovakia.'],
  ['airport', 'w:Letisko Košice', 'Letisko Košice', 'Košice Airport', 'Medzinárodné letisko (KSC).', 'International airport (KSC).'],
  ['airport', 'w:Letisko Poprad-Tatry', 'Letisko Poprad-Tatry', 'Poprad–Tatry Airport', 'Jedno z najvyššie položených medzinárodných letísk v Európe (TAT).', 'One of the highest international airports in Europe (TAT).'],
  ['airport', 'w:Letisko Sliač', 'Letisko Sliač', 'Sliač Airport', 'Letisko spoločné pre civilnú a vojenskú prevádzku (SLD).', 'Joint civil and military airport (SLD).'],
];

// Map resources: real deposits, springs and products, tied to the municipality known for them.
export const RESOURCES = [
  ['gold', 'Kremnica'], ['gold', 'Hodruša-Hámre'],
  ['silver', 'Banská Štiavnica'],
  ['copper', 'Špania Dolina'], ['copper', 'Smolník'], ['copper', 'Slovinky'],
  ['iron', 'Nižná Slaná'], ['iron', 'Rudňany'], ['iron', 'Rožňava'],
  ['salt', 'Prešov'],
  ['opal', 'Červenica', 48.9, 21.45],
  ['magnesite', 'Jelšava'], ['magnesite', 'Lubeník'],
  ['talc', 'Gemerská Poloma'],
  ['coal', 'Handlová'], ['coal', 'Nováky'], ['coal', 'Čáry'],
  ['oil', 'Gbely'], ['gas', 'Láb'], ['gas', 'Vysoká pri Morave'],
  ['uranium', 'Novoveská Huta', 48.92, 20.52, 'Spišská Nová Ves'],
  ['antimony', 'Pezinok'], ['antimony', 'Dúbrava', 49.03, 19.5],
  ['zeolite', 'Nižný Hrabovec'],
  ['thermal', 'Piešťany'], ['thermal', 'Trenčianske Teplice'], ['thermal', 'Turčianske Teplice'],
  ['thermal', 'Bešeňová'], ['thermal', 'Podhájska'], ['thermal', 'Veľký Meder'], ['thermal', 'Štúrovo'],
  ['thermal', 'Vrbov'], ['thermal', 'Rajecké Teplice'], ['thermal', 'Sklené Teplice'], ['thermal', 'Dudince'],
  ['thermal', 'Bojnice'], ['thermal', 'Vyšné Ružbachy'], ['thermal', 'Kováčová', 48.6, 19.1], ['thermal', 'Dunajská Streda'],
  ['horses', 'Topoľčianky'], ['sheep', 'Zázrivá'], ['sheep', 'Detva'], ['sheep', 'Zvolenská Slatina'],
  ['mineral', 'Baldovce'], ['mineral', 'Martin'], ['mineral', 'Santovka'], ['mineral', 'Kláštor pod Znievom'],
  ['mineral', 'Lipovce'], ['mineral', 'Cigeľka'],
  ['sugar', 'Sereď'], ['sugar', 'Trenčianska Teplá'],
];

// Rivers drawn on the map, by width class.
export const RIVERS = {
  3: ['Dunaj'],
  2: ['Váh', 'Morava', 'Hron', 'Tisa', 'Bodrog', 'Hornád', 'Ipeľ', 'Dunajec', 'Malý Dunaj', 'Latorica', 'Laborec', 'Ondava', 'Nitra', 'Orava', 'Poprad'],
  1: ['Slaná', 'Rimava', 'Torysa', 'Topľa', 'Uh', 'Kysuca', 'Turiec', 'Žitava', 'Myjava', 'Bodva', 'Hnilec', 'Krupinica', 'Slatina', 'Cirocha', 'Muráň', 'Bebrava', 'Revúca', 'Biela Orava', 'Čierny Váh', 'Belá', 'Dolný Dudváh', 'Rajčanka', 'Rudava', 'Štiavnica', 'Handlovka', 'Olšava'],
};

// Public reports of brown bears in 2026, up to 17 December, by district. Typed from the picture the State Nature
// Conservancy publishes at https://www.pozormedved.sk/aktualna-mapa-hlaseni/. Districts not listed had none.
export const BEARS = {
  date: '2026-12-17',
  total: 2593, // as printed in the source: 1,490 + 1,103
  reports: {
    'Liptovský Mikuláš': 692, 'Banská Bystrica': 286, 'Prievidza': 245, 'Poprad': 177, 'Martin': 168, 'Zvolen': 85,
    'Detva': 81, 'Žilina': 75, 'Žiar nad Hronom': 75, 'Ružomberok': 72, 'Turčianske Teplice': 68, 'Brezno': 57,
    'Košice-okolie': 56, 'Gelnica': 43, 'Revúca': 41, 'Spišská Nová Ves': 33, 'Prešov': 31, 'Medzilaborce': 29,
    'Trenčín': 21, 'Kežmarok': 17, 'Snina': 16, 'Vranov nad Topľou': 15, 'Dolný Kubín': 14, 'Poltár': 14,
    'Rožňava': 13, 'Tvrdošín': 12, 'Svidník': 11, 'Stropkov': 10, 'Rimavská Sobota': 9, 'Humenné': 9,
    'Topoľčany': 8, 'Bardejov': 8, 'Sobrance': 8, 'Ilava': 7, 'Považská Bystrica': 7, 'Stará Ľubovňa': 7,
    'Žarnovica': 7, 'Lučenec': 7, 'Sabinov': 6, 'Banská Štiavnica': 6, 'Čadca': 5, 'Kysucké Nové Mesto': 5,
    'Krupina': 5, 'Bytča': 4, 'Púchov': 4, 'Levice': 4, 'Bánovce nad Bebravou': 3, 'Nové Mesto nad Váhom': 3,
    'Námestovo': 2, 'Partizánske': 2, 'Nitra': 2, 'Levoča': 2, 'Skalica': 1, 'Myjava': 1,
    'Piešťany': 1, 'Bratislava': 1, 'Zlaté Moravce': 1, 'Veľký Krtíš': 1,
  },
};
