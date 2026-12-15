# BRIEF: Filippo Manzini, portfolio

Intervistato il 14/12/2026. Risposte dell'utente riportate testualmente; le decisioni delegate ("carta bianca", "decidi tu") sono marcate **[delegato]**.

## Le otto domande

1. **Tono e riferimenti.** "giocoso, professionale, informale, preciso e tecnico". Nessun riferimento esterno indicato.
2. **Percorso.** "l'ultima cosa penso dovrebbe essere un'invito a contattarmi irrifiutabile, l'inizio le mie occupazioni attuali, nel mezzo ci sta la storia della mia vita". Apertura richiesta: "adesso sto facendo questi lavori, ma dove è iniziato tutto?"
3. **Energia.** "carta bianca, deve stupire, far capire che il mio lavoro per me e' come un gioco spesso" **[delegato]**
4. **Sensazione e momento unico.** "il visitatore deve pensare di ritrovarsi nel futuro, deve essere emozionato, eccitato a vedere cio che sta vedendo e pensare 'WOW, Figa sta roba' e la cosa che deve restare piu impressa e' quanto mi piaccia fare quello che faccio, usando appunto il collegamento bambino che gioca-uomo che continua a giocare in un altro modo"
5. **Cosa nessun altro sito fa.** "parte da raccontare oggi, poi flashback a quando ero piccolo, l'avatar ringiovanisce e diventa piu piccolo, cammina percorrendo la sua strada (...) crescendo (invecchiando) pian piano l'avatar come fosse un timelapse della mia vita"
6. **Distanza dal minimal.** "decidi tu in base alle altre risposte" **[delegato]**: *giocoso tecnico*, notte futuristica scura con un solo accento lime da HUD di gioco. Niente viola, niente neon, niente crema e ottone.
7. **Mondo unico o scene.** "un mondo unico cinematografico, questo e' il mio universo il mio mondo la mia storia"
8. **Materiale.** Primo videogioco: Minecraft. Due foto (frontale e profilo) per i tratti fisici. CV in PDF.

Altro dall'utente: avatar "digitale che mi somigli, non un avatar fotorealistico". Stile: AirPods, felpa con zip, cappuccio sempre alzato. Filo conduttore: "da bambino mi sono appassionato con i videogiochi, mi sono laureato insegnando a una macchina a giocare, sto facendo la magistrale ramo videogame e quando lavoro programmando mi sembra un gioco". Citazione: "scrivendo un paio di righe di codice sarei riuscito a far fare al pc qualsiasi cosa io abbia voluto, mi sono sentito onnipotente".

Tratti dalle foto: capelli castano scuro mossi con frangia folta sulla fronte, occhi castani, sopracciglia dritte e scure, barba corta e baffi leggeri, viso rotondo, carnagione chiara.

## Linea temporale (CV + correzioni dell'utente)

| Quando | Cosa |
|---|---|
| infanzia | il primo videogioco (Minecraft), poi le prime righe di codice |
| 2021 | diploma tecnico, Informatica e telecomunicazioni |
| 2021–2025 | laurea in Informatica, Università di Ferrara, 93/110. Tesi: IA, API e UI per Trionfo e Tressette |
| 2024–2025 | tirocinio: Università di Ferrara e CNR ISOF, rete neurale con una variante di MCTS (PyTorch, FastAPI) |
| 2025 | magistrale in Informatica alla Statale di Milano, indirizzo videogiochi; Junior Software Analyst Developer in Tecneva, consulenza per ATM (da 08/2025) |
| 02/2026 | Comfortables e ComfortLogistics |
| 07/2026 | Dental Comfortables |
| 10/2026 | Full-Stack Developer e Technical Project Lead, InvisionTech Group (EGIS Net, EGIS Web, VisionEcosystem) |

Non pubblicati: telefono, data di nascita, indirizzo. L'anno e l'età del primo gioco non sono noti: il testo non li inventa.

## Grammatica

**Continuous world** (uniqueness.md §2.4), realizzata come mondo 3D in tempo reale invece che con clip video. Lo stage fisso è un `<canvas>` WebGL; nel flusso del documento c'è solo lo spacer; i testi stanno in un unico livello fisso con finestre calcolate sull'intero percorso; la nav è una mappa cliccabile delle tappe; la chiusura è l'arrivo in un luogo dello stesso mondo e la CTA è un oggetto in quel luogo.

Perché le altre sette hanno perso:
- *Filmic one-shot*: atti fissati in sequenza, ma l'utente chiede un mondo unico dove "si cammina": con gli atti ci sono giunture.
- *Chaptered editorial*: tagli netti e pagine da leggere; qui è richiesto "un mondo unico cinematografico".
- *Live surface*: il prodotto non è un software da far provare.
- *Typographic poster*: l'avatar è il cuore della richiesta, non il testo.
- *Gallery / catalog*: i progetti sono tappe di una storia, non una collezione.
- *Split stage*: il confronto bambino/adulto c'è, ma come trasformazione nel tempo, non come due colonne.
- *Rhythmic cutlist*: tagli rapidi, l'opposto di un timelapse continuo.

Il motore `scrollcraft.js` non è usato: la sua modalità worldflight riproduce clip video, qui il mondo è renderizzato in tempo reale. Gli stessi vincoli sono implementati nella pagina con GSAP ScrollTrigger e Lenis (lo stack scelto dall'utente).

## Mossa firma

**Lo scroll è il timelapse di una vita.** L'avatar cammina lungo la sua strada e la rotella decide la sua età: scorrendo in giù cresce (8 → 24 anni, proporzioni, felpa che cambia colore e taglia, il cappuccio che si alza verso i 15, gli AirPods, la barba); scorrendo in su ringiovanisce. La luce della strada e gli edifici esistono solo fin dove lui è arrivato: al momento clou il mondo si costruisce fino all'orizzonte.

## Frase da raccontare

"È il sito dove scorri e un ragazzo cresce davanti a te: parte da bambino col suo primo videogioco e, quando scopre il codice, tutta la strada davanti a lui si accende fino all'orizzonte."

## Curva emotiva (scritta prima della partitura)

| # | Tappa | Emozione | Cosa la provoca |
|---|---|---|---|
| 1 | Oggi | curiosità | l'avatar adulto, cappuccio alzato, ti guarda e segue il puntatore; il mondo intorno è già acceso |
| 2 | Portale | vertigine | la domanda "Ma dove è iniziato tutto?" su un pannello lime che sale e riempie lo schermo; dietro il mondo salta all'infanzia, poi il pannello si svuota da un foro al centro e mostra il bambino |
| 3 | Il primo gioco | tenerezza | il bambino seduto su una sedia davanti a una vecchia TV, inquadratura bassa e vicina, luce calda e fioca |
| 4 | Il codice (**picco**) | meraviglia | buio quasi totale, una riga di codice, poi la strada si accende fino all'orizzonte mentre il mondo si costruisce e la camera si alza alle sue spalle |
| 5 | Diploma | slancio | la camera di lato, lui cammina e cresce; l'antenna della scuola di telecomunicazioni |
| 6 | Università e tirocinio | complicità | carte da gioco che fluttuano e un albero di ricerca: "ho insegnato a una macchina a giocare" |
| 7 | Milano e lavoro | fiducia | progetti veri come oggetti lungo la strada, con link reali |
| 8 | Player 2 | invito | di nuovo alla scrivania di oggi: si gira verso di te e ti porge un controller |

Adiacenti tutte diverse. **Silenzio d'autore**: il primo 15% del picco è volutamente buio e senza testo (la verifica non deve trattarlo come scroll morto).

## Picco

"Lo schermo si è spento, il bambino ha scritto una riga e tutta la strada davanti a lui si è accesa fino all'orizzonte." Tappa 4, la più lunga (2,6 altezze schermo su 13).

## Contratto dei livelli (apertura)

| Livello | Cosa | Movimento |
|---|---|---|
| Lontano | campo di curve di livello (al posto di cielo e nebbia) | deriva lenta; sotto il puntatore le linee si piegano e diventano iridescenti |
| Medio | scrivania con monitor e lampada | segue la camera |
| Soggetto | avatar adulto | respira, gira la testa verso il puntatore |
| Primo piano | blocchi sospesi vicino all'obiettivo (tolti nella revisione 7) | parallasse più forte, sfumati nel campo di curve |
| Atmosfera | polvere luminosa | deriva lenta indipendente |
| Testo | `<h1>` e sottotitolo HTML | stabile, traslazione max 4vh |

## Partitura (13 altezze schermo + 1 di atterraggio)

| Tappa | Ampiezza | Dispositivo 3D | Perché |
|---|---|---|---|
| Oggi | 1,2 | camera ferma, parallasse del puntatore, avatar che guarda | presentarsi: ti guarda negli occhi |
| Portale | 1,6 | pannello DOM a tutto schermo (clip-path, poi maschera radiale); taglio del mondo a v 2,0 dietro il pannello | teletrasporto all'inizio del viaggio, niente strada al contrario |
| Il primo gioco | 1,3 | inquadratura bassa e statica, avatar seduto | intimità prima del picco |
| Il codice | 2,6 | buio, poi onda di luce e gru alle spalle | il cambiamento più grande ha più spazio |
| Cammino (3 tappe) | 5,2 | carrellata laterale a passo costante, oggetti in primo piano che passano davanti | il timelapse vero e proprio |
| Player 2 | 1,1 | camera frontale bassa, CTA nell'oggetto | arrivo, si ferma e tiene |

Fuori dalla fascia "6-7 atti a 13,6-13,8vh": 8 tappe su 13vh di percorso.

## Fingerprint gate

Registro vuoto: prima build, nessuna riga da superare.

## Feel check (dopo la verifica, foglio `lab/desktop-sheet.jpg`)

Una parola per atto, scritta guardando il foglio prima di riaprire la curva:

| Atto | Sentito | Previsto | Nota |
|---|---|---|---|
| Oggi | curiosità | curiosità | ok |
| Portale | vertigine | vertigine | (prima era un riavvolgimento; sostituito su richiesta, vedi sotto) |
| Il primo gioco | tenerezza | tenerezza | ok |
| Il codice | attesa | (silenzio d'autore) | buio voluto, lo schermo è l'unica luce |
| Onnipotente | meraviglia | meraviglia | era debole: inquadratura laterale, bambino fuori campo. Ora la camera è dietro le sue spalle sull'asse della strada |
| Diploma / Università | slancio | slancio | ok; il palo e l'albero MCTS spostati più avanti per non stare dietro alla testa |
| Milano | riconoscimento | complicità | vicino abbastanza: il pad gigante fa l'occhiolino |
| Lavoro | fiducia | fiducia | ok |
| Player 2 | invito | invito | si chiude dove si è aperto, la scena resta ferma |

## Revisione 2 (feedback dell'utente)

> "vorrei che lo sfondo e l'hover sul mouse assomigliasse molto di piu a questo sito: https://www.layernine.it/it [...] dovremmo rifare il modellino 3d dell'avatar per crearlo molto piu dettagliato e molto piu realistico (ma sempre cartoon). inoltre, per il flashback, ci si dovrebbe teletrasportare direttamente all'inizio del viaggio, non fare la strada al contrario"

- Sfondo: cielo, nebbia e cupola tolti. Un effetto di post-processing disegna curve di livello grigie su fondo quasi nero dove c'è il cielo e ci sfuma la scena con la distanza; il pavimento ha le stesse curve. Il puntatore lascia una scia che piega le linee e le tinge di iridescenza, che poi svanisce.
- Cursore: un punto che segue il mouse e diventa un anello sopra link, pulsanti e il controller 3D; scuro sul lime.
- Flashback: il riavvolgimento è sostituito dal portale lime descritto nella curva. In reduced motion il pannello compare e scompare solo in opacità.
- Avatar: rifatto da zero. Volto scolpito (arcate, naso, zigomi, labbra, mento), occhi con iride, palpebre che sbattono, sopracciglia folte, ciuffo a ciocche, barba corta dipinta nello shader, mani con dita, felpa con tasca a marsupio, zip, coulisse con puntali, polsini e fondo a coste, cappuccio con fodera, jogger, sneaker con lacci.

## Revisione 3 (feedback dell'utente)

> "Usa questo pacchetto allegato per ricreare lo sfondo, ricopia lo stile dello sfondo, le tecnologie e tutto il necessario. e come base per il modello 3d utilizza il progetto .blend che ho allegato, deve restare pressoche uguale, ma cambia il colore della felpa: deve essere nera e il cappuccio alzato. poi per il resto dell'animazione, la trasformazione da bambino ad adulto ecc, modifica la base per ottenere tutto il necessario"

- Sfondo: il pacchetto `sfondo-topografico` è portato così com'è. `src/gl/mini.ts` e `src/gl/shaders.ts` sono copiati, cioè il wrapper WebGL2, la scia ping-pong e il simplex noise. Campo, aberrazione a tre canali, iridescenza, vignetta e colori (#151515, #343434, lime) sono gli stessi di `HeroField`. La scia gira in un render target three.js a ¼ di risoluzione e il campo è un effetto di post-processing dopo il tone mapping. Il preloader è quello del pacchetto (`src/gl/Loader.tsx`): rivela le linee dal centro con il fronte lime, mostra la %, e finisce solo quando il mondo e il modello sono pronti.
- Modello: la base `hoodie-teen-rigged.blend` passa per `tools/avatar/build_avatar.py`, che produce `public/avatar/filippo.glb`.
  - Mesh ridotta da 300k a 60k facce, con il viso protetto.
  - Felpa nera nella texture. La texture verde originale va in `hoodie-kid.webp`.
  - Cappuccio alzato costruito sulla testa, con uno shape key che lo ripiega nel colletto. Uno shape key mette i capelli sotto il cappuccio.
  - Del file resta solo la camminata.
- Animazione: la camminata del file è scorrevole con la strada. Le pose sono direzioni delle ossa nello spazio del modello: braccia giù, mani nella tasca, seduto con il controller, braccio teso col pad.
- Età: l'età scala le ossa, cioè il corpo più piccolo, la testa più grande e le gambe più corte. Il bambino ha la felpa verde originale e il cappuccio giù. Verso i 14 anni la felpa diventa nera, verso i 15 il cappuccio si alza.

## Revisione 4 (feedback dell'utente)

> "Il cappuccio non mi piace, togliamolo dalla testa, la felpa deve essere tutta nera senza striscia bianca in mezzo e potresti fare qualche piccola modifica al viso del modello per renderlo un minimo piu simile al mio viso. inoltre dovremmo far fare anche qualche altra animazione, non solo la camminata, si dovrebbe fermare in idle quando appaiono alcune scritte, dovrebbe camminare su degli scalini nella parte in cui spiego la formazione e dovrebbe un salto prima di proporre "per me e' ancora un gioco"."

Questa revisione sostituisce il cappuccio alzato della revisione 3.

- Modello: niente cappuccio alzato, resta solo quello abbassato del modello base. La felpa è tutta nera, compresa la striscia chiara. Il viso è ritoccato verso il suo:
  - mandibola e guance un po' più piene, per un viso più tondo;
  - capelli castano scuro;
  - barba corta e baffi leggeri dipinti sulla pelle.
- Soste: a ogni stazione (diploma, università, Milano, lavoro) si ferma per 0,38 vh mentre la scritta è su. Si gira verso chi guarda, respira, sposta il peso e segue il puntatore con la testa.
- Scalini: la formazione è una salita. C'è una rampa dopo il diploma e una dopo l'università. Milano è la cima, poi si scende fino al lavoro. Gli scalini seguono le piastrelle della strada. Sulla rampa le ginocchia salgono di più a ogni passo e la camera sale con lui.
- Salto: entrando nella chiusura, prima di "Per me è ancora un gioco", fa un salto di gioia con le braccia in alto. Il salto parte una volta, a tempo, ogni volta che lo scroll ci passa in avanti. Non c'è con il movimento ridotto.

## Revisione 5 (feedback dell'utente)

> "Dobbiamo aggiustare un paio di cose, lo sfondo è troppo confusionario, i palazzi li rimuoverei completamente lasciando solo il nuovo sfondo preso da layernine, mi sembra inoltre che l'effetto con di hover sullo sfondo sia stato rimosso, verificalo perché forse è solo un bug per il fatto che sto usando il pc da remoto. Il joystick passato dal modellino 3d alla fine della scena non è ben posizionato e dovremmo aumentare il livello di dettaglio del joystick. Infine la strada che percorre il modellino 3d camminando è troppo lunga lasciando molti momenti morti tra una scena e l'altra: dovremmo fissare la velocità massima di scroll per evitare che le gambe camminando si muovano troppo velocemente"

- Sfondo: niente più palazzi. Dietro la strada e le stazioni c'è solo il campo topografico.
- Hover: funzionava già. I palazzi coprivano quasi tutto il campo, che si vede solo dove la scena è vuota. Ora la scia segue qualsiasi mouse o penna, anche dove le media query dicono "coarse" (desktop remoti, portatili touch).
- Joystick: più dettagliato (croce, quattro tasti, due levette con anello, dorsali, grilletti, tasto home, barra luminosa). Lo stesso modello è sulla scrivania e a Milano. In chiusura lo tiene per il bordo superiore nel pugno, con faccia e impugnature verso chi guarda.
- Strada: lunga circa la metà. Le stazioni sono a 7, 13, 19 e 25, e oggi è a 34,5 perché la scena iniziale resta com'era. La camminata dura 4,2 vh invece di 5,2, quindi la traccia passa da 13 a 12 vh.
- Velocità: il playhead del mondo non fa mai camminare l'avatar a più di 1,7 cicli di passo al secondo (circa 2,3 unità/s da adulto). Se lo scroll va più veloce, il mondo lo raggiunge camminando. I testi seguono lo stesso playhead, così restano in sincronia con l'avatar. I salti dalla mappa non hanno il limite.


## Revisione 6 (feedback dell'utente)

> "usa questo modellino del joystick invece di quello attuale, guarda il progetto blender allegato. inoltre, dopo aver sostituito il modello aggiusta anche la presa del joystick nella scena finale"

- Joystick: il modello è il `game-controller.blend` dell'utente, esportato com'è (texture PBR a 1024 px in WebP, LED blu sul tasto home) in `public/props/controller.glb`, centrato. Lo stesso modello è in mano, sulla scrivania e a Milano. Il LED pulsa quando il joystick è cliccabile.
- Presa: il joystick è figlio dell'osso della mano destra, quindi segue ogni rotazione del polso. Il pugno (senza ossa delle dita) stringe l'impugnatura sinistra, il resto pende in avanti con i tasti verso chi guarda.

## Revisione 7 (feedback dell'utente)

> "nella scena "il primo gioco" inizialmente il modellino 3d si siede su un cubo che inizialmente gli attraversa le gambe, inoltre la televisione con questi pixel e' orribile, usa questo modello di blend allegato da sostituire con la televisione di quella scena. i pixel dello schermo che volano in giro successivamente rimuovili. poi sostituisci la sedia nella stessa scena (cubo) con il secondo progetto blend allegato"

- TV e sedia sono i modelli `old-crt-tv.blend` e `dining-chair.blend` dell'utente, esportati come sono (texture a 1024 px in WebP) in `public/props/tv.glb` e `public/props/chair.glb`. Lo schermo mostra l'effetto neve del modello, solo luce: la luce dello schermo non lo brucia.
- Seduta: lui sta in piedi a x 0 e, sedendosi, porta il bacino indietro di `SIT_BACK` sulla sedia, che sta alle sue spalle. In piedi non tocca più niente. Il cuscino è a 50 cm: da bambino ha i piedi che penzolano.
- I pixel che uscivano dallo schermo e i cubi sospesi sono stati tolti del tutto (`createBlocks`). Le camere dell'infanzia si sono spostate di 30 cm per inquadrare sedia e TV, anche in verticale su mobile.

## Revisione 8 (unslop, scelte dell'utente)

Rifinitura, non ridisegno: palette grafite e lime, Archivo, Geist, layout e mondo 3D restano.

- Titoli e logo al massimo a peso 600 (erano 720–860), "Ma dove è iniziato tutto?" in frase normale invece che in maiuscolo.
- Titoli senza punto finale; i paragrafi lo tengono.
- Spaziatura sulla griglia da 4 px, testo in tre ruoli (niente grigi scritti a mano), bottone "Scrivimi" senza vetro sfocato.
- Bloom dimezzato (intensità 0,45, soglia 0,9): strisce della strada, anelli e LED brillano meno.

## Revisione 9 (feedback dell'utente)

> "tutte le tappe, apparte la prima e l'ultima, sono troppo poco evidenti, il personaggio si ferma per troppo poco tempo. probabilmente perche il limite di velocita' non blocca anche il numero di input di scroll in ingresso [...] ci sono effetti ed entrate in scena dei testi troppo poco evidenti, prendi esempio dal prima "ma dove tutto e' iniziato" [...] usa sempre lenis per gli effetti del testo."

- La rotella non corre più avanti al personaggio: Lenis (`virtualScroll`) scarta l'input oltre 0,12 vh dalla testina, quindi lo scroll si ferma quando si ferma la rotella.
- Dove un testo è a schermo la testina avanza a passo di lettura: 1,5 s più 0,07 s a parola. Prima, da fermo, la tappa si attraversava in pochi fotogrammi perché il limite contava solo i passi.
- Entrate dei testi guidate dallo scroll di Lenis: il titolo entra sotto una barra lime che lo scopre, una linea di scansione stampa il resto riga per riga, "Mi sono sentito onnipotente" atterra parola per parola.
- Anche il touch passa da Lenis (`syncTouch`) con lo stesso limite: un trascinamento non porta la pagina oltre 0,12 vh dall'avatar, e quando il dito si alza la pagina si ferma (niente lancio inerziale).

## Revisione 10 (SEO)

- Dominio: https://filippo-manzini.comfortables.eu/ (canonical, Open Graph, Twitter Card, JSON-LD Person e WebSite in `index.html`; `public/sitemap.xml`, `public/robots.txt`, `public/og.jpg` 1200x630 dall'hero).
- Keyword: sviluppatore full stack Milano, siti portfolio, siti vetrina, e-commerce. Su scelta dell'utente il finale ora dice "Raccontami il tuo progetto: un sito portfolio, un sito vetrina o un e-commerce."
- `sameAs` vuoto finché non arrivano i link dei profili.

## Revisione 11 (correzioni, stesso design e testi)

- Nessun testo sotto la barra o sotto la mappa: i blocchi lasciano libera tutta la mappa, sfumatura compresa (`--map-h`), e la barra in alto (`--bar-h`). Un blocco più alto dello spazio disponibile (telefoni bassi, orizzontale, finestre basse) si rimpicciolisce fino a starci (`src/fit.ts`).
- Le entrate seguono ancora lo scroll di Lenis, ma una volta che il blocco è a schermo finiscono da sole entro 1,2 s: un titolo non resta mai sotto la barra lime. La linea di scansione passa dietro le lettere.
- Niente più fotogrammi neri: il mondo si riaccende prima che la stanza dell'infanzia (con lo schermo, unica luce) scenda; tutte le scene vengono compilate e caricate sotto il loader (`<Preload all />`, gioco della TV disegnato una volta).
- Touch: su richiesta dell'utente si torna allo scroll nativo con l'inerzia ("scorrendo velocemente con il dito, lo scroll sembra bloccato o a scatti"). Il dito non viene più fermato e la testina lo segue senza le soste di lettura; il limite della revisione 9 resta per la rotella.
- "Mi sono sentito onnipotente" è centrato con gli inset invece di `translate`, che GSAP incorporava nella sua trasformazione e portava con sé cambiando layout.
