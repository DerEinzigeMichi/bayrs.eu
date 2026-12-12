export const hardExplanations: Record<string, string> = {
  "Welche Aufgabe hat DNS hauptsächlich?":
    "Das Domain Name System (DNS) übersetzt menschenlesbare Domainnamen wie bayrs.eu in numerische IP-Adressen.",
  "Wie lang ist eine IPv4-Adresse?":
    "Eine IPv4-Adresse besteht aus 32 Bit, die klassisch als vier durch Punkte getrennte Oktette (0–255) geschrieben werden.",
  "Wofür steht SQL?":
    "SQL (Structured Query Language) ist die Standardsprache zum Abfragen, Einfügen und Verwalten relationaler Datenbanken.",
  "Was bedeutet der HTTP-Statuscode 404?":
    "HTTP 404 signalisiert, dass der Server unter der angefragten URL keine passende Ressource finden konnte.",
  "Welche OSI-Schicht ist für Routing zuständig?":
    "Die Vermittlungsschicht (Layer 3) bestimmt anhand von IP-Adressen den Pfad von Datenpaketen durch Teilnetze.",
  "Wie schnell ist Licht im Vakuum ungefähr?":
    "Die Vakuumlichtgeschwindigkeit c beträgt exakt 299.792,458 km pro Sekunde — gerundet rund 300.000 km/s.",
  "Wer komponierte die Oper „Die Zauberflöte“?":
    "Wolfgang Amadeus Mozart komponierte das Singspiel 1791 kurz vor seinem Tod für das Freihaustheater in Wien.",
  "Mit welcher frühen Kultur wird die Keilschrift besonders verbunden?":
    "Die Sumerer in Mesopotamien entwickelten um 3200 v. Chr. die ersten keilförmigen Schriftzeichen auf Tontafeln.",
  "Wie heißt der größte Mond des Saturns?":
    "Titan übertrifft sogar den Planeten Merkur an Durchmesser und besitzt als einziger Mond eine dichte Stickstoffatmosphäre.",
  "In welchem Jahr begann die Französische Revolution?":
    "Mit dem Sturm auf die Bastille am 14. Juli 1789 begann der Umsturz der französischen Monarchie.",
  "Wie heißt die Hauptstadt der Mongolei?":
    "Ulaanbaatar liegt am Fluss Tuul im zentralen Norden der Mongolei und ist kältester Hauptstadtstandort der Welt.",
  "Welcher Standard kann Zeichen vieler verschiedener Schriftsysteme darstellen?":
    "Unicode weist jedem Schriftzeichen, Symbol und Emoji weltweit einen eindeutigen Codepunkt zu.",
  "Welche IPv4-Adresse ist für den lokalen Loopback reserviert?":
    "Der Bereich 127.0.0.0/8 ist für den lokalen Rechner reserviert; 127.0.0.1 ist meist als localhost verknüpft.",
  "Wie viele Bits umfasst eine IPv6-Adresse?":
    "IPv6 nutzt 128-Bit-Adressen in hexadezimaler Schreibweise und löst damit die Adressknappheit von IPv4.",
  "Welche HTTP-Statusnummer steht typischerweise für eine erfolgreiche Anfrage?":
    "HTTP 200 OK bestätigt, dass die Anfrage erfolgreich verarbeitet und die Antwort im Body geliefert wurde.",
  "Welche Datenstruktur arbeitet nach dem LIFO-Prinzip?":
    "Beim Stapel (Stack) wird nach „Last In, First Out“ immer das zuletzt abgelegte Element zuerst wieder entnommen.",
  "Worauf basiert asymmetrische Verschlüsselung grundsätzlich?":
    "Ein öffentlicher Schlüssel verschlüsselt Daten oder prüft Signaturen, während nur der private Schlüssel entschlüsselt oder signiert.",
  "Wie viele Bits hat ein SHA-256-Hash?":
    "SHA-256 erzeugt unabhängig von der Eingabelänge stets einen 256 Bit (32 Byte) langen Prüfsumme-Hash.",
  "Welches Protokoll sichert die Transportverbindung ab, auf der HTTPS aufbaut?":
    "Transport Layer Security (TLS) verschlüsselt den Datenstrom und authentifiziert den Server per Zertifikat.",
  "In welcher Einheit wird die Frequenz gemessen?":
    "Ein Hertz (Hz) entspricht einer vollständigen Schwingung oder einem Ereignis pro Sekunde.",
  "Welche chemische Formel hat Ozon?":
    "Ozon (O₃) ist ein energiereiches Molekül aus drei Sauerstoffatomen, das in der Stratosphäre UV-Strahlung filtert.",
  "Welcher Planet braucht am kürzesten für einen Umlauf um die Sonne?":
    "Als innerster Planet unseres Sonnensystems umrundet Merkur die Sonne in nur rund 88 Erdtagen.",
  "Wie heißt die Grenze eines Schwarzen Lochs, hinter der Licht nicht entkommen kann?":
    "Am Ereignishorizont übersteigt die benötigte Fluchtgeschwindigkeit die Lichtgeschwindigkeit, sodass nichts mehr nach außen dringt.",
  "Wie heißt die Linie bei 0 Grad geografischer Breite?":
    "Der Äquator teilt die Erdkugel genau zwischen Nord- und Südpol in Nord- und Südhalbkugel.",
  "Welche Datenstruktur arbeitet nach dem FIFO-Prinzip?":
    "Bei einer Warteschlange (Queue) wird nach „First In, First Out“ das zuerst eingefügte Element zuerst verarbeitet.",
  "Welcher HTTP-Statuscode steht für eine dauerhafte Weiterleitung (Moved Permanently)?":
    "HTTP 301 weist Browser und Suchmaschinen an, eine Ressource dauerhaft unter der neuen Ziel-URL abzurufen.",
  "Welcher HTTP-Statuscode signalisiert „Forbidden“ (Zugriff verweigert)?":
    "HTTP 403 bedeutet, dass der Server die Anfrage versteht, aber mangels Berechtigung ausdrücklich verweigert.",
  "Welche Zeitkomplexität hat die binäre Suche in einem sortierten Array im Worst Case?":
    "Weil jeder Vergleich den verbleibenden Suchbereich halbiert, benötigt die binäre Suche maximal O(log n) Schritte.",
  "Wofür steht ACID im Zusammenhang mit Datenbanktransaktionen?":
    "ACID garantiert bei Transaktionen Atomarität, Konsistenz, Isolation und Dauerhaftigkeit gespeicherter Änderungen.",
  "Welches Protokoll arbeitet verbindungslos auf der Transportschicht?":
    "UDP verzichtet auf Verbindungsaufbau und Paketwiederholung und eignet sich daher für Echtzeit-Streaming, DNS oder Spiele.",
  "Welche Zeichenkodierung verwendet eine variable Länge von 1 bis 4 Bytes pro Zeichen?":
    "UTF-8 kodiert ASCII-Zeichen mit 1 Byte und alle übrigen Unicode-Zeichen platzsparend mit bis zu 4 Bytes.",
  "Wie heißt das Verfahren, bei dem mehrere logische Netzwerke über denselben physischen Switch getrennt werden?":
    "Virtual Local Area Networks (VLANs) trennen Broadcast-Domänen logisch nach IEEE 802.1Q auf derselben Hardware.",
  "Wofür steht DHCP in Netzwerken?":
    "Das Dynamic Host Configuration Protocol teilt Geräten beim Verbinden automatisch IP-Adresse, Subnetzmaske und Gateway zu.",
  "Welcher Port wird standardmäßig für DNS-Anfragen verwendet?":
    "Klassische DNS-Abfragen nutzen standardmäßig Port 53 über UDP (für kurze Anfragen) oder TCP (für größere Antworten).",
  "Was beschreibt das CAP-Theorem bei verteilten Systemen?":
    "Bei einer Netzwerkpartitionierung kann ein verteiltes System höchstens Konsistenz oder Verfügbarkeit gleichzeitig garantieren.",
  "Welcher Algorithmus findet kürzeste Pfade in einem Graphen mit nicht-negativen Kantengewichten?":
    "Edsger Dijkstras Algorithmus erweitert schrittweise den Knoten mit der geringsten bekannten Gesamtdistanz vom Startpunkt.",
  "Welches HTTP-Anfrageverfahren ist laut Spezifikation idempotent, dient aber zum vollständigen Ersetzen einer Ressource?":
    "PUT legt eine Ressource unter einer festen URI neu an oder ersetzt sie vollständig, sodass Wiederholungen denselben Zustand ergeben.",
  "Wie nennt man einen Speicherbereich, der häufig genutzte Daten für schnelleren Zugriff zwischenspeichert?":
    "Ein Cache hält häufig benötigte Daten in schnellerem Speicher vor, um Latenz und Rechenlast zu senken.",
  "Welches Linux-Kommando zeigt laufende Prozesse in Echtzeit interaktiv an?":
    "Der Befehl `top` listet aktive Prozesse samt CPU- und Speicherverbrauch fortlaufend aktualisiert im Terminal auf.",
  "In welcher Einheit wird der elektrische Leitwert gemessen?":
    "Ein Siemens (S) entspricht dem Kehrwert eines Ohms (1 S = 1/Ω) und ehrt den Erfinder Werner von Siemens.",
  "Welches Teilchen im Atomkern trägt keine elektrische Ladung?":
    "Neutronen sind elektrisch neutral und stabilisieren gemeinsam mit positiv geladenen Protonen den Atomkern.",
  "Wie heißt das am häufigsten vorkommende Element im Universum?":
    "Rund drei Viertel der sichtbaren baryonischen Materie im Universum bestehen aus Wasserstoff.",
  "Wie heißt das am häufigsten vorkommende Gas in der Erdatmosphäre?":
    "Etwa 78 Prozent der trockenen Erdatmosphäre bestehen aus molekularem Stickstoff (N₂).",
  "Bei welcher Temperatur treffen sich Celsius- und Fahrenheit-Skala am selben Zahlenwert?":
    "Bei exakt −40 Grad zeigen sowohl ein Celsius- als auch ein Fahrenheit-Thermometer denselben Zahlenwert (−40 °C = −40 °F).",
  "Wie heißt die SI-Einheit für Energie und Arbeit?":
    "Ein Joule entspricht der Energie, die benötigt wird, um einen Körper mit einem Newton Kraft einen Meter weit zu bewegen.",
  "Welcher Wert bezeichnet den absoluten Nullpunkt in Grad Celsius ungefähr?":
    "Bei 0 Kelvin (−273,15 °C) besitzen Teilchen die geringstmögliche thermische Energie; tiefer lässt sich kein System abkühlen.",
  "Wie heißt das Protein in roten Blutkörperchen, das Sauerstoff bindet?":
    "Hämoglobin transportiert dank seiner eisenhaltigen Häm-Gruppen Sauerstoff von der Lunge zu den Körpergeweben.",
  "Welche Galaxie ist unsere nächste große Nachbargalaxie zur Milchstraße?":
    "Die Spiralgalaxie Andromeda (M31) liegt rund 2,5 Millionen Lichtjahre entfernt und nähert sich der Milchstraße.",
  "Wie nennt man den Übergang eines Stoffes direkt vom festen in den gasförmigen Zustand?":
    "Bei der Sublimation — etwa bei Trockeneis (festem CO₂) — überspringt der Stoff die flüssige Phase komplett.",
  "Welches Element hat die Ordnungszahl 6 im Periodensystem?":
    "Kohlenstoff besitzt sechs Protonen im Kern und bildet dank seiner vier Bindungselektronen die Grundlage organischer Chemie.",
  "Wer entdeckte 1928 das Penicillin?":
    "Der schottische Mediziner Alexander Fleming bemerkte, dass ein Schimmelpilz der Gattung Penicillium Bakterien auf einer Kulturplatte abtötete.",
  "Wie heißt die kleinste Einheit des Lebens, die eigenständig existieren kann?":
    "Jedes bekannte Lebewesen besteht aus mindestens einer Zelle, die Stoffwechsel, Vererbung und Abgrenzung durch eine Membran vereint.",
  "Welcher Effekt erklärt die scheinbare Ablenkung bewegter Luftmassen auf der rotierenden Erde?":
    "Die Corioliskraft lenkt Winde und Meeresströmungen auf der Nordhalbkugel nach rechts und auf der Südhalbkugel nach links ab.",
  "Wie heißt der größte Mond des Jupiters?":
    "Ganymed ist mit über 5.260 Kilometern Durchmesser der größte Mond im gesamten Sonnensystem.",
  "Wie heißt die Hauptstadt von Kasachstan?":
    "Astana löste 1997 Almaty als Hauptstadt des flächenmäßig größten Binnenstaats der Erde ab.",
  "Welcher See ist der tiefste Süßwassersee der Erde?":
    "Der sibirische Baikalsee reicht bis zu 1.642 Meter tief und speichert rund ein Fünftel des flüssigen Süßwassers der Erde.",
  "Welches Land hat die längste Küstenlinie der Welt?":
    "Durch unzählige Inseln, Buchten und Fjorde summiert sich Kanadas Küstenlinie auf über 202.000 Kilometer.",
  "Durch welche Meerenge ist Europa an seiner schmalsten Stelle von Afrika getrennt?":
    "An der Straße von Gibraltar trennen stellenweise nur rund 14 Kilometer Wasser Spanien von Marokko.",
  "Wie heißt die Hauptstadt von Neuseeland?":
    "Wellington liegt an der Südspitze der Nordinsel Neuseelands an der stürmischen Cookstraße.",
  "In welchem heutigen Land liegt die antike Felsenstadt Petra?":
    "Die Nabatäer schlugen ab dem 3. Jahrhundert v. Chr. monumentale Fassaden wie das Schatzhaus in den Sandstein Jordaniens.",
  "Welcher Fluss mündet nicht ins Meer, sondern in einen See oder ein Binnenbecken (Binnenfluss)?":
    "Die Wolga fließt rund 3.530 Kilometer durch Russland und mündet ins abflusslose Kaspische Meer.",
  "Welches Gebirge trennt geografisch oft Europa und Asien im Osten?":
    "Das rund 2.400 Kilometer lange Uralgebirge verläuft von Nord nach Süd quer durch Russland.",
  "Wie heißt der tiefste bekannte Punkt der Weltmeere?":
    "Das Challengertief im westpazifischen Marianengraben fällt fast 11.000 Meter unter den Meeresspiegel ab.",
  "Welches afrikanische Land ist komplett von Südafrika umschlossen?":
    "Das Gebirgskönigreich Lesotho ist als Enklave vollständig vom Staatsgebiet Südafrikas umgeben.",
  "In welchem Jahr wurde der Westfälische Frieden geschlossen?":
    "Die Friedensverträge von Münster und Osnabrück beendeten 1648 den Dreißigjährigen Krieg.",
  "Wie hieß die erste Frau, die einen Nobelpreis erhielt?":
    "Marie Curie erhielt 1903 den Physik-Nobelpreis für die Erforschung der Radioaktivität und 1911 zusätzlich den Chemie-Nobelpreis.",
  "Welcher römische Kaiser machte das Christentum im 4. Jahrhundert faktisch zur geduldeten und geförderten Religion?":
    "Konstantin der Große beendete mit der Mailänder Vereinbarung 313 die Christenverfolgung und förderte die Kirche massiv.",
  "In welchem Jahr wurde die Magna Carta erstmals unterzeichnet?":
    "Englische Barone zwangen König Johann Ohneland 1215 zur Besiegelung der Magna Carta Libertatum als Schutz vor Willkür.",
  "Welche Stadt war Hauptstadt des Byzantinischen Reiches?":
    "Kaiser Konstantin erhob das alte Byzantion am Bosporus 330 als Konstantinopel zur neuen Hauptstadt des Reiches.",
  "Wer gilt als erste bekannte Computerprogrammiererin für ihre Arbeit an Babbages Analytical Engine?":
    "Ada Lovelace veröffentlichte 1843 einen Algorithmus zur Berechnung von Bernoulli-Zahlen und erkannte das universelle Potenzial von Rechenmaschinen.",
  "In welchem Jahr endete der Zweite Weltkrieg in Europa?":
    "Mit der bedingungslosen Kapitulation der Wehrmacht am 8. Mai 1945 endete der Zweite Weltkrieg in Europa.",
  "Welcher Vertrag beendete 1919 formell den Kriegszustand zwischen Deutschland und den Alliierten?":
    "Der Vertrag von Versailles wurde am 28. Juni 1919 unterzeichnet und regelte Gebietsabtretungen sowie Reparationen.",
  "Welche Zivilisation erbaute die Inkastadt Machu Picchu?":
    "Die Inka errichteten die hochgelegene Bergstadt im 15. Jahrhundert in den peruanischen Anden.",
  "In welchem Jahr wurde die Bundesrepublik Deutschland gegründet?":
    "Mit dem Inkrafttreten des Grundgesetzes am 23. Mai 1949 wurde die Bundesrepublik Deutschland gegründet.",
  "Wie lautet der ungefähre Wert der Eulerschen Zahl e?":
    "Die Basis des natürlichen Logarithmus ist eine irrationale Zahl und beträgt gerundet 2,718.",
  "Wie heißt die Zahl, die durch kein weiteres Primfaktorprodukt als sich selbst und 1 teilbar ist und die einzige gerade Primzahl darstellt?":
    "Jede größere gerade Zahl ist durch 2 teilbar, weshalb 2 die kleinste und einzige gerade Primzahl bleibt.",
  "Was ergibt der Logarithmus zur Basis 2 von 1024?":
    "Da 2¹⁰ gleich 1024 ist, beträgt log₂(1024) genau 10.",
  "Wie viele Flächen hat ein reguläres Ikosaeder?":
    "Ein Ikosaeder ist einer der fünf Platonischen Körper und wird von genau 20 gleichseitigen Dreiecken begrenzt.",
  "Welcher Satz beschreibt in rechtwinkligen Dreiecken den Zusammenhang a² + b² = c²?":
    "Der Satz des Pythagoras verknüpft die Quadrate der beiden Katheten mit dem Quadrat der Hypotenuse.",
  "Wie lautet die Fakultät von 5 (5!)?":
    "Die Fakultät 5! berechnet sich als 1 × 2 × 3 × 4 × 5 und ergibt genau 120.",
  "Wer schrieb den Roman „1984“?":
    "George Orwell veröffentlichte seine berühmte Dystopie über Totalitarismus und Überwachung („Big Brother“) im Jahr 1949.",
  "Welcher Komponist schuf die „Brandenburgischen Konzerte“?":
    "Johann Sebastian Bach stellte die sechs barocken Instrumentalkonzerte 1721 als Bewerbungsmappe für den Markgrafen von Brandenburg zusammen.",
  "Wie heißt der Roman von Franz Kafka, in dem Gregor Samsa als Ungeziefer erwacht?":
    "Franz Kafkas 1915 erschienene Erzählung „Die Verwandlung“ beginnt mit dem ikonischen Erwachen des Handlungsreisenden Gregor Samsa.",
  "Welcher Baustil ist typisch für Notre-Dame de Paris mit Spitzbögen und Strebewerk?":
    "Die französische Gotik ermöglichte durch Spitzbögen, Kreuzrippengewölbe und äußere Strebepfeiler hohe, lichtdurchflutete Kathedralen.",
  "Wer malte das berühmte Gemälde „Guernica“?":
    "Pablo Picasso schuf das monumentale Antikriegsgemälde 1937 nach der Bombardierung der baskischen Stadt Guernica.",
  "Wie heißt die traditionelle griechische Tragödie von Sophokles über den König von Theben?":
    "In „König Ödipus“ erfährt der Herrscher schrittweise, dass sich eine alte Prophezeiung trotz aller Flucht erfüllt hat.",
  "Welche Epoche der europäischen Musik folgte direkt auf den Barock?":
    "Nach dem Spätbarock ab etwa 1750 löste die Klassik (insbesondere die Wiener Klassik) den polyphonen Stil ab.",
  "Wofür steht die Abkürzung OLED bei Displays?":
    "Bei Organic Light Emitting Diodes leuchtet jeder Bildpunkt aus organischen Halbleitern selbst — echtes Schwarz braucht keine Hintergrundbeleuchtung.",
  "Welcher Erfinder entwickelte das Wechselstrom-Induktionsmotorenprinzip maßgeblich mit?":
    "Nikola Tesla patentierte Ende der 1880er-Jahre zentrale Komponenten für Mehrphasen-Wechselstrommotoren und -übertragung.",
  "In welcher Einheit wird die Taktfrequenz moderner Prozessoren typischerweise angegeben?":
    "Ein Gigahertz entspricht einer Milliarde Taktzyklen pro Sekunde.",
  "Welcher Effekt wird in Solarzellen genutzt, um Licht direkt in elektrische Energie umzuwandeln?":
    "Beim photovoltaischen Effekt setzen Photonen in einem Halbleiterübergang Ladungsträger frei und erzeugen so Gleichspannung.",
  "Was misst ein Barometer?":
    "Ein Barometer erfasst den aktuellen atmosphärischen Luftdruck und hilft dadurch bei der Wettervorhersage und Höhenmessung.",
  "Wofür steht RAID bei Datenspeichersystemen?":
    "RAID bündelt mehrere Laufwerke logisch, um je nach Level Ausfallsicherheit (Redundanz) oder höhere Lese-/Schreibgeschwindigkeit zu erreichen.",
  "Wie nennt man den Marktpreis, bei dem angebotene und nachgefragte Menge übereinstimmen?":
    "Am Gleichgewichtspreis schneiden sich Angebots- und Nachfragekurve, sodass der Markt vollständig geräumt wird.",
  "Welcher Begriff bezeichnet eine Marktform mit nur einem einzigen Anbieter?":
    "In einem Monopol kontrolliert ein einziger Anbieter das gesamte Marktangebot für ein bestimmtes Gut oder eine Leistung.",
  "Wie nennt man die Entfernungseinheit, die der Strecke entspricht, die Licht in einem Jahr zurücklegt?":
    "Ein Lichtjahr entspricht rund 9,46 Billionen Kilometern und dient in der Astronomie als Entfernungsmaß.",
  "Zwischen welchen beiden Planeten befindet sich der Haupt-Asteroidengürtel unseres Sonnensystems?":
    "Zwischen Mars und Jupiter kreisen hunderttausende felsige und metallische Asteroiden um die Sonne.",
  "Welches Format wird für digitale TLS-Zertifikate im Webstandard häufig nach X.509 kodiert?":
    "X.509-Zertifikate werden meist binär im DER-Format oder Base64-kodiert mit Kopf- und Fußzeilen im PEM-Format gespeichert.",
  "Wie heißt das Prinzip der Objektorientierung, bei dem eine Unterklasse Methoden der Oberklasse übernimmt?":
    "Durch Vererbung kann eine abgeleitete Klasse Eigenschaften und Methoden einer Basisklasse wiederverwenden oder spezialisieren.",
  "Welcher Befehl in SQL entfernt alle Zeilen einer Tabelle, behält aber die Tabellenstruktur bei und ist meist schneller als ein ungefiltertes DELETE?":
    "TRUNCATE TABLE gibt komplette Datenseiten der Tabelle auf einen Schlag frei, statt jede Zeile einzeln im Transaktionslog zu löschen.",
  "Welcher HTTP-Statuscode steht für „Too Many Requests“ (Rate-Limiting)?":
    "HTTP 429 informiert den Client, dass er innerhalb eines Zeitfensters zu viele Anfragen gesendet hat.",
  "Welcher HTTP-Statuscode steht für „Bad Gateway“?":
    "HTTP 502 tritt auf, wenn ein Reverse Proxy oder Gateway vom vorgeschalteten Upstream-Server eine ungültige Antwort erhält.",
  "Welche Datenstruktur ermöglicht im Durchschnitt O(1)-Zugriff über Schlüssel?":
    "Eine Hash-Tabelle bildet Schlüssel per Hashfunktion direkt auf Array-Indizes ab und ermöglicht so konstante Zugriffszeit im Mittel.",
  "Wofür steht CORS im Webbrowser-Sicherheitsmodell?":
    "Cross-Origin Resource Sharing steuert über HTTP-Header, welche fremden Origins per JavaScript auf Antworten eines Servers zugreifen dürfen.",
  "Welches Schlüsselwort in SQL verbindet Zeilen aus zwei Tabellen anhand einer gemeinsamen Bedingung?":
    "JOIN verknüpft Datensätze zweier Tabellen meist über Primär- und Fremdschlüssel zu einer gemeinsamen Ergebnismenge.",
  "Was verhindert der `SameSite`-Cookie-Attribute-Mechanismus hauptsächlich?":
    "Mit `SameSite=Lax` oder `Strict` sendet der Browser Cookies nicht ungefragt bei fremden Cross-Site-Anfragen mit und erschwert so CSRF-Angriffe.",
  "Welche Zeitkomplexität hat Quicksort im durchschnittlichen Fall?":
    "Durch geschickte Pivot-Teilung sortiert Quicksort im Mittel in O(n log n) Schritten (im Worst Case jedoch O(n²)).",
  "Wofür steht REST bei Web-APIs?":
    "Representational State Transfer beschreibt zustandslose Web-Architekturen rund um eindeutige Ressourcen-URIs und Standard-HTTP-Methoden.",
  "Welcher Port wird standardmäßig für verschlüsseltes SMTPS (Submission/TLS) häufig neben 587 genutzt?":
    "Port 465 ist für implizites TLS beim Mailversand über SMTP reserviert, während Port 587 STARTTLS nutzt.",
  "Wie heißt das Verfahren in Git, bei dem Commits eines Branches auf eine neue Basis übertragen werden?":
    "`git rebase` spielt die Commits eines Feature-Branches sauber auf die Spitze des aktualisierten Ziel-Branches neu auf.",
  "Welches Prinzip in React sorgt dafür, dass UI-Änderungen über einen virtuellen Baum effizient abgeglichen werden?":
    "Bei der Reconciliation vergleicht React den neuen virtuellen Komponentenbaum mit dem vorherigen und aktualisiert nur geänderte DOM-Knoten.",
  "Wofür steht JWT in der Web-Authentifizierung?":
    "Ein JSON Web Token überträgt signierte Claims kompakt im Header.Payload.Signatur-Format zwischen Diensten.",
  "Welche Normalform in relationalen Datenbanken verlangt, dass alle Attribute atomar sind?":
    "Die Erste Normalform (1NF) verbietet mehrwertige Attribute oder verschachtelte Listen innerhalb einer Tabellenzelle.",
  "Welches Protokoll nutzt der Befehl `ping` typischerweise?":
    "`ping` sendet Echo-Request-Pakete des Internet Control Message Protocol (ICMP) und misst die Antwortzeit.",
  "Was beschreibt „Idempotenz“ bei einer API-Operation?":
    "Eine idempotente Operation kann bei Netzwerkfehlern gefahrlos wiederholt werden, weil das Endergebnis identisch bleibt.",
  "Wie lautet das erste Gesetz der Thermodynamik sinngemäß?":
    "Der Energieerhaltungssatz besagt, dass die Gesamtenergie in einem abgeschlossenen System stets konstant bleibt.",
  "Welches Element hat das chemische Symbol W?":
    "Das extrem hitzebeständige Metall Wolfram erhielt sein Symbol „W“ (im Englischen auch Tungsten genannt) von seinem deutschen Namen.",
  "Welches Element hat das chemische Symbol Pb?":
    "„Pb“ stammt vom lateinischen Wort „plumbum“ für das Schwermetall Blei.",
  "Wie heißt die Konstante h in der Quantenphysik?":
    "Max Planck führte das Wirkungsquantum h 1900 ein, um die Wärmestrahlung Schwarzer Körper korrekt zu beschreiben.",
  "Welcher Teil der Zelle wird oft als „Kraftwerk der Zelle“ bezeichnet, weil dort ATP produziert wird?":
    "Mitochondrien gewinnen über die Atmungskette den universellen Energieträger Adenosintriphosphat (ATP).",
  "Wie heißt die Bindung zwischen zwei Atomen, bei der Elektronenpaare gemeinsam genutzt werden?":
    "Bei einer kovalenten (Atombindung) teilen sich beteiligte Atome gemeinsame Elektronenpaare, um stabile Edelgaskonfigurationen zu erreichen.",
  "Welcher pH-Wert gilt bei 25 °C für reines Wasser als neutral?":
    "Reines Wasser hat bei 25 °C eine ausgeglichene Konzentration von H⁺- und OH⁻-Ionen, was genau pH 7 entspricht.",
  "Wie heißt der Effekt, bei dem sich die Frequenz einer Welle durch Bewegung von Quelle oder Beobachter verschiebt?":
    "Christian Doppler beschrieb 1842 die Frequenzänderung, die man etwa bei einer vorbeifahrenden Sirene hört.",
  "Welches Teilchen vermittelt die elektromagnetische Wechselwirkung im Standardmodell?":
    "Photonen sind die masselosen Austauschteilchen (Eichbosonen) der elektromagnetischen Kraft.",
  "Wie heißt der größte bekannte Vulkan im Sonnensystem auf dem Mars?":
    "Der Schildvulkan Olympus Mons erhebt sich rund 22 bis 26 Kilometer hoch — fast dreimal so hoch wie der Mount Everest.",
  "Welches Organell in Pflanzenzellen enthält Chlorophyll für die Photosynthese?":
    "Chloroplasten besitzen eigene Membranen und Chlorophyll-Pigmente, mit denen sie Sonnenlicht in chemische Energie umwandeln.",
  "In welcher Einheit wird der magnetische Fluss gemessen?":
    "Die Einheit Weber (Wb) ehrt den deutschen Physiker Wilhelm Eduard Weber.",
  "Wie heißt die Theorie, die die Entstehung des Universums aus einem extrem dichten Anfangszustand beschreibt?":
    "Die Urknalltheorie erklärt die Ausdehnung des Weltalls und die kosmische Hintergrundstrahlung vor rund 13,8 Milliarden Jahren.",
  "Welches Edelgas entsteht häufig beim radioaktiven Zerfall von Uran und Thorium im Boden?":
    "Das radioaktive Edelgas Radon kann aus Gestein aufsteigen und sich in schlecht belüfteten Kellern anreichern.",
  "Wie heißt das Enzym, das bei der DNA-Replikation den neuen DNA-Strang synthetisiert?":
    "Die DNA-Polymerase verknüpft passende Nukleotide entlang der Einzelstrang-Vorlage zu einem neuen Doppelstrang.",
  "Wie heißt die Hauptstadt von Bhutan?":
    "Thimphu liegt auf über 2.300 Metern Höhe in einem Tal des Himalaya und ist Regierungssitz Bhutans.",
  "Welcher Fluss ist der längste Fluss Europas?":
    "Die Wolga ist rund 3.530 Kilometer lang und übertrifft damit deutlich die Donau als zweitlängsten Fluss Europas.",
  "In welchem Land liegt der Titicacasee gemeinsam mit Bolivien?":
    "Der auf rund 3.812 Metern gelegene Titicacasee liegt auf dem Anden-Hochplateau zwischen Peru und Bolivien.",
  "Wie heißt die Hauptstadt von Estland?":
    "Tallinn liegt am Finnischen Meerbusen gegenüber von Helsinki und besitzt eine mittelalterliche Altstadt.",
  "Welcher Staat ist nach Fläche der kleinste souveräne Staat der Welt?":
    "Die Vatikanstadt misst lediglich 0,44 Quadratkilometer und ist dennoch ein völkerrechtlich anerkanntes Völkerrechtssubjekt.",
  "Wie heißt die Meerenge zwischen Alaska und Russland?":
    "Die rund 85 Kilometer breite Beringstraße verbindet den Pazifik mit dem Arktischen Ozean und trennt Nordamerika von Asien.",
  "In welchem Land liegt die Wüste Atacama, eine der trockensten Regionen der Erde?":
    "Die Atacama erstreckt sich im Norden Chiles zwischen Anden und Pazifik und gilt als trockenste nicht-polare Wüste.",
  "Wie heißt die Hauptstadt von Uruguay?":
    "Montevideo liegt am Nordufer des Río de la Plata gegenüber von Buenos Aires.",
  "Welcher afrikanische Staat hat gleich drei Hauptstädte (Pretoria, Kapstadt, Bloemfontein)?":
    "Südafrika verteilt seine Staatsgewalten auf Pretoria (Regierung), Kapstadt (Parlament) und Bloemfontein (Oberstes Berufungsgericht).",
  "Wie heißt das größte Korallenriffsystem der Welt?":
    "Das Great Barrier Reef erstreckt sich über mehr als 2.300 Kilometer vor der Küste Queenslands in Australien.",
  "In welchem Jahr begann die Reformation traditionell mit Luthers Thesenanschlag in Wittenberg?":
    "Am 31. Oktober 1517 veröffentlichte Martin Luther seine 95 Thesen gegen den Ablasshandel.",
  "Wie hieß das politische Bündnis bzw. die Phase der Entspannung und Verträge unter Bundeskanzler Willy Brandt?":
    "Mit der Neuen Ostpolitik suchte Willy Brandt ab 1969 den Ausgleich mit der Sowjetunion, Polen und der DDR.",
  "In welchem Jahr wurde die Europäische Union durch den Vertrag von Maastricht formell gegründet (Inkrafttreten)?":
    "Der Vertrag von Maastricht trat am 1. November 1993 in Kraft und schuf die Europäische Union.",
  "Welcher griechische Stadtstaat war in der Antike für seine strenge militärische Erziehung (Agoge) bekannt?":
    "Sparta richtete seine Gesellschaft streng auf militärische Disziplin und das staatliche Erziehungssystem der Agoge aus.",
  "Wer war der letzte Kaiser des Römischen Reiches im Westen (476 n. Chr. abgesetzt)?":
    "Der germanische Heerführer Odoaker setzte den jungen Kaiser Romulus Augustulus im Jahr 476 ab.",
  "In welchem Jahr fand die erste bemannte Mondlandung (Apollo 11) statt?":
    "Im Juli 1969 erreichte Apollo 11 als erste Mission mit Menschen an Bord das Mare Tranquillitatis auf dem Mond.",
  "Wie hieß die geheime US-Forschungsinitiative im Zweiten Weltkrieg zum Bau der ersten Atombombe?":
    "Unter wissenschaftlicher Leitung von J. Robert Oppenheimer entwickelte das Manhattan-Projekt bis 1945 die ersten Kernwaffen.",
  "Welcher Vertrag teilte 843 das Fränkische Reich unter den Enkeln Karls des Großen auf?":
    "Der Vertrag von Verdun schuf ein West-, Mittel- und Ostfrankenreich und prägte damit die spätere Staatenkarte Europas.",
  "In welchem Jahr endete die Apartheid-Ära mit den ersten freien Wahlen für alle Bürger in Südafrika?":
    "Im April 1994 fanden die ersten allgemeinen, freien Wahlen statt, aus denen Nelson Mandela als Präsident hervorging.",
  "Wer prägte das berühmte Zitat „Cogito, ergo sum“ (Ich denke, also bin ich)?":
    "Der französische Philosoph René Descartes formulierte diesen Grundsatz 1637 in seinem „Discours de la méthode“.",
  "Wie lautet der Grenzwert von (1 + 1/n)ⁿ für n gegen unendlich?":
    "Diese klassische Folge konvergiert gegen die Eulersche Zahl e (≈ 2,71828), die auch bei stetiger Verzinsung auftritt.",
  "Wie nennt man eine ganze Zahl größer als 1, die genau zwei positive Teiler hat?":
    "Eine Primzahl ist ausschließlich durch 1 und sich selbst ohne Rest teilbar.",
  "Was ist die Ableitung von f(x) = eˣ?":
    "Die natürliche Exponentialfunktion eˣ ist die einzige (nicht-triviale) Funktion, die mit ihrer eigenen Ableitung übereinstimmt.",
  "Wie viele Ecken hat ein reguläres Dodekaeder?":
    "Ein Dodekaeder besteht aus 12 regelmäßigen Fünfecken, die sich in genau 20 Ecken und 30 Kanten treffen.",
  "Welcher Mathematiker formulierte den berühmten „Großen Fermatschen Satz“?":
    "Pierre de Fermat notierte die Vermutung um 1637 am Rand eines Buches; bewiesen wurde sie erst 1994/95 von Andrew Wiles.",
  "Wie lautet das Ergebnis von sin(90°) im Gradmaß?":
    "Am Einheitskreis erreicht die y-Koordinate bei einem Winkel von 90° ihr Maximum von genau 1.",
  "Welche imaginäre Einheit i erfüllt die Gleichung i² = ?":
    "Die imaginäre Einheit i erweitert die reellen auf die komplexen Zahlen, indem per Definition i² = −1 gilt.",
  "Wie heißt die Folge, bei der jede Zahl die Summe der beiden vorhergehenden Zahlen ist (1, 1, 2, 3, 5, 8, ...)?":
    "Leonardo von Pisa (Fibonacci) beschrieb diese Zahlenfolge bereits 1202 im „Liber abaci“.",
  "Wer schrieb den Roman „Schuld und Sühne“ (Verbrechen und Strafe)?":
    "Fjodor Dostojewski veröffentlichte den psychologischen Klassiker um den Studenten Raskolnikow im Jahr 1866.",
  "Welcher Architekt entwarf das berühmte Guggenheim-Museum in Bilbao?":
    "Frank Gehry entwarf die skulpturale Titan-Fassade am Nervión-Fluss, die 1997 eröffnet wurde.",
  "Wie heißt die Oper von Richard Wagner, die mit dem „Walkürenritt“ bekannt wurde?":
    "„Die Walküre“ ist der zweite Teil von Wagners vierteiligem Opernzyklus „Der Ring des Nibelungen“.",
  "Welcher Schriftsteller erhielt 1929 den Nobelpreis für Literatur, unter anderem für „Buddenbrooks“?":
    "Das Nobelkomitee würdigte Thomas Mann 1929 ausdrücklich für seinen großen Gesellschaftsroman „Buddenbrooks“.",
  "Wie heißt der berühmte griechische Dichter, dem „Ilias“ und „Odyssee“ zugeschrieben werden?":
    "Die beiden ältesten erhaltenen Großepen der europäischen Literatur gelten traditionell als Werke Homers.",
  "Welcher Kunststil des frühen 20. Jahrhunderts wurde unter anderem von Pablo Picasso und Georges Braque begründet?":
    "Der Kubismus zerlegte Gegenstände ab etwa 1907 in geometrische Flächen und zeigte mehrere Perspektiven gleichzeitig.",
  "Wie heißt das bekannte Werk von Niccolò Machiavelli über politische Macht?":
    "In „Der Fürst“ (1513 verfasst) analysiert Machiavelli nüchtern, wie Herrscher politische Macht erlangen und sichern.",
  "Wofür steht MOSFET in der Elektronik?":
    "Ein Metal-Oxide-Semiconductor Field-Effect Transistor steuert Ströme nahezu leistungslos über ein elektrisches Feld am Gate.",
  "Welcher Halbleiter-Effekt ermöglicht es LEDs, Licht auszusenden?":
    "Bei der Elektrolumineszenz rekombinieren Elektronen und Löcher am p-n-Übergang und geben die Energiedifferenz als Photonen ab.",
  "Was beschreibt die „Nyquist-Shannon-Abtasttheorem“-Grenze?":
    "Ein bandbegrenztes Signal lässt sich nur dann verlustfrei rekonstruieren, wenn es mit mehr als der doppelten Maximalfrequenz abgetastet wird.",
  "Wofür steht LiDAR bei autonomen Fahrzeugen und Vermessung?":
    "LiDAR misst Entfernungen mittels gepulster Laserstrahlen und erstellt daraus hochauflösende 3D-Punktwolken der Umgebung.",
  "Welches Prinzip nutzt ein Transformator zur Spannungsänderung bei Wechselstrom?":
    "Ein zeitlich veränderliches Magnetfeld im Eisenkern induziert in der Sekundärspule eine Spannung proportional zum Windungsverhältnis.",
  "Was beschreibt das „Pareto-Optimum“ in der Ökonomie?":
    "In einem Pareto-optimalen Zustand gibt es keine Umverteilung mehr, die jemanden besserstellt, ohne einen anderen zu benachteiligen.",
  "Wie nennt man die Situation, in der wenige große Anbieter den Markt dominieren?":
    "In einem Oligopol teilen sich wenige Unternehmen den Markt und beobachten Preis- und Produktentscheidungen gegenseitig genau.",
  "Was misst der Gini-Koeffizient?":
    "Der Gini-Koeffizient liegt zwischen 0 (völlige Gleichverteilung) und 1 (maximale Konzentration bei einer Person).",
  "Wofür steht „ROI“ in der Betriebswirtschaft?":
    "Der Return on Investment setzt den erzielten Gewinn ins Verhältnis zum eingesetzten Kapital.",
  "Wie heißt der Punkt in der Umlaufbahn eines Planeten, an dem er der Sonne am nächsten ist?":
    "Im Perihel erreicht ein Planet seine höchste Bahngeschwindigkeit auf der elliptischen Umlaufbahn (Gegenstück: Aphel).",
  "Wie heißt die Grenze um einen Stern, innerhalb derer flüssiges Wasser auf einem Planeten möglich ist?":
    "In der habitablen Zone stimmt der Abstand zum Stern so, dass Wasser auf der Oberfläche weder dauerhaft verdampft noch gefriert.",
  "Welcher Stern ist der Erde nach der Sonne am nächsten?":
    "Der Rote Zwerg Proxima Centauri im Alpha-Centauri-System liegt rund 4,24 Lichtjahre entfernt.",
  "Welches Entwurfsmuster stellt sicher, dass von einer Klasse nur genau eine Instanz existiert?":
    "Das Singleton-Muster kapselt den Konstruktor und liefert über eine statische Methode stets dieselbe einzige Instanz.",
  "Wofür steht „CI/CD“ in der modernen Softwareentwicklung?":
    "CI/CD automatisiert Tests, Builds und Auslieferungen nach Code-Änderungen, um Fehler früh zu erkennen.",
  "Welcher Linux-Befehl ändert die Zugriffsrechte einer Datei?":
    "`chmod` (change mode) setzt Lese-, Schreib- und Ausführungsrechte für Besitzer, Gruppe und übrige Benutzer.",
  "Was ist ein „Deadlock“ in der nebenläufigen Programmierung?":
    "Bei einem Deadlock hält jeder Prozess eine Ressource und wartet zyklisch auf eine andere, sodass keiner fortfahren kann.",
  "Welches Format nutzt JSON-Schema zur Validierung von?":
    "Mit JSON-Schema lassen sich Pflichtfelder, Datentypen, Längen und Wertebereiche von JSON-Nutzdaten automatisch prüfen.",
  "Welcher HTTP-Header wird vom Client typischerweise genutzt, um ein Bearer-Token zu senden?":
    "Der Header `Authorization: Bearer <token>` übermittelt Zugriffstoken standardisiert an geschützte APIs.",
  "Wie heißt das kryptografische Verfahren, bei dem zwei Parteien über einen unsicheren Kanal ein gemeinsames Geheimnis vereinbaren?":
    "Whitfield Diffie und Martin Hellman veröffentlichten 1976 das erste praktische Verfahren für öffentlichen Schlüsselaustausch.",
  "Was bedeutet „Zero Trust“ in der IT-Sicherheit?":
    "Zero Trust prüft jede Anfrage explizit auf Identität, Gerätezustand und Berechtigung — selbst innerhalb des eigenen Netzwerks.",
  "Wie heißt die Einheit der radioaktiven Aktivität (Zerfälle pro Sekunde)?":
    "Ein Becquerel (Bq) entspricht genau einem radioaktiven Atomkernzerfall pro Sekunde und ehrt Henri Becquerel.",
  "Welches Teilchen im Atom bestimmt maßgeblich die Ordnungszahl eines chemischen Elements?":
    "Die Anzahl der Protonen im Atomkern (Kernladungszahl) legt eindeutig fest, um welches chemische Element es sich handelt.",
  "Wie heißt die äußerste Schicht der Erdatmosphäre, die in den Weltraum übergeht?":
    "In der Exosphäre oberhalb von etwa 500 bis 1.000 Kilometern sind Gasteilchen so dünn verteilt, dass sie kaum noch zusammenstoßen.",
  "Welcher Wissenschaftler formulierte die drei Gesetze der Planetenbewegung?":
    "Johannes Kepler beschrieb Anfang des 17. Jahrhunderts die elliptischen Bahnen der Planeten.",
  "Wie nennt man die Temperatur, bei der ein Supraleiter seinen elektrischen Widerstand verliert?":
    "Unterhalb der materialspezifischen Sprungtemperatur fließt elektrischer Strom in einem Supraleiter völlig verlustfrei.",
  "Wie heißt die Hauptstadt von Laos?":
    "Vientiane liegt am Fluss Mekong direkt an der Grenze zu Thailand.",
  "Welches Land hat die meisten Zeitzonen einschließlich seiner Überseegebiete?":
    "Durch seine Überseedepartements und -gebiete im Atlantik, Pazifik und Indischen Ozean umfasst Frankreich zwölf Zeitzonen.",
  "Wie heißt der tiefste See in Afrika?":
    "Der Tanganjikasee im Ostafrikanischen Graben erreicht bis zu 1.470 Meter Tiefe und ist nach dem Baikalsee der zweittiefste See der Erde.",
  "In welchem Jahr fiel Konstantinopel an das Osmanische Reich?":
    "Sultan Mehmed II. eroberte die byzantinische Hauptstadt am 29. Mai 1453.",
  "Wie hieß das erste weltweite Computernetzwerk-Vorläuferprojekt der US-Forschungsbehörde DARPA?":
    "Das 1969 gestartete ARPANET erprobte Paketvermittlung zwischen Universitäten und bildete die Grundlage des heutigen Internets.",
  "Welcher Komponist schrieb die „Vier Jahreszeiten“?":
    "Der venezianische Barockkomponist Antonio Vivaldi veröffentlichte die vier berühmten Violinkonzerte 1725.",
  "Wer schrieb das philosophische Werk „Also sprach Zarathustra“?":
    "Friedrich Nietzsche verfasste das 1883–1885 erschienene Werk über den „Übermenschen“ und die ewige Wiederkehr.",
  "Wie heißt der Satz, der besagt, dass es unendlich viele Primzahlen gibt (bewiesen in den „Elementen“)?":
    "Euklid bewies per Widerspruch: Das Produkt aller bekannten Primzahlen plus 1 liefert stets einen neuen Primteiler.",
  "Was ist der Wert von 0! (Fakultät von 0) per Definition?":
    "0! wird als leeres Produkt per Definition gleich 1 gesetzt, damit Kombinatorik-Formeln wie der Binomialkoeffizient konsistent bleiben.",
  "Welche Datenstruktur verwendet Git intern, um Commits, Bäume und Blobs eindeutig zu identifizieren?":
    "Git adressiert jedes Objekt über den kryptografischen Hashwert seines Inhalts, wodurch Änderungen sofort erkennbar sind.",
};
