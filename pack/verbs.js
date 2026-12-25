/* verbs.js — content of the exercise «الأفعال الشاذة والمنفصلة» (js/verbs.js, docs/engine.md). Written once by hand, no request to anyone.
   IRR, one verb per line:   infinitive|present|Präteritum|Partizip II|meaning|sentence with [helping verb] and [participle]|its meaning|options
     present «es gelingt»: the pronoun when it is not «er». A modal has no participle here, its sentence shows [the Präteritum].
     options: «~» hat and sein are both heard, so nobody is asked; «p:a,b» and «k:a,b» wrong forms by hand, where the made ones would be real words.
   SEP, one verb per line:   prefix|infinitive|meaning|h:main clause with *verb and [prefix]=meaning|p,m,n,z: a second sentence=meaning
     p Perfekt, m after a modal verb, n verb at the end of a subordinate clause, z with «zu». */
(()=>{
'use strict';
const LANG=window.LANG;
const IRR={A1:`
sein|ist|war|gewesen|يكون|Ich [bin] gestern zu Hause [gewesen].|كنتُ أمس في البيت.|p:seinte,wäre;k:geseint,gewart
haben|hat|hatte|gehabt|يملك / عنده|Wir [haben] gestern keine Zeit [gehabt].|لم يكن عندنا وقت أمس.|p:habte,hätte;k:gehaben,gehat
werden|wird|wurde|geworden|يصبح|Er [ist] letzte Woche krank [geworden].|مرض في الأسبوع الماضي.|p:werdete,würde;k:gewerdet,gewurden
gehen|geht|ging|gegangen|يذهب|Wir [sind] am Samstag ins Kino [gegangen].|ذهبنا يوم السبت إلى السينما.
kommen|kommt|kam|gekommen|يأتي|Sie [ist] heute zu spät [gekommen].|جاءت اليوم متأخّرة.
fahren|fährt|fuhr|gefahren|يذهب بمركبة / يقود|Wir [sind] mit dem Zug nach Köln [gefahren].|سافرنا بالقطار إلى كولونيا.
laufen|läuft|lief|gelaufen|يركض / يمشي|Die Kinder [sind] zur Schule [gelaufen].|مشى الأطفال إلى المدرسة.
bleiben|bleibt|blieb|geblieben|يبقى|Am Sonntag [sind] wir zu Hause [geblieben].|بقينا يوم الأحد في البيت.
essen|isst|aß|gegessen|يأكل|Ich [habe] zu Mittag Fisch [gegessen].|أكلتُ سمكاً على الغداء.
trinken|trinkt|trank|getrunken|يشرب|Er [hat] heute nur Wasser [getrunken].|لم يشرب اليوم إلا الماء.
schlafen|schläft|schlief|geschlafen|ينام|Ich [habe] heute Nacht gut [geschlafen].|نمتُ الليلة جيّداً.
lesen|liest|las|gelesen|يقرأ|Sie [hat] das Buch in zwei Tagen [gelesen].|قرأت الكتاب في يومين.
schreiben|schreibt|schrieb|geschrieben|يكتب|Ich [habe] meiner Schwester einen Brief [geschrieben].|كتبتُ رسالة إلى أختي.
sprechen|spricht|sprach|gesprochen|يتكلّم|Wir [haben] lange am Telefon [gesprochen].|تكلّمنا طويلاً على الهاتف.
sehen|sieht|sah|gesehen|يرى|Ich [habe] dich gestern im Park [gesehen].|رأيتكِ أمس في الحديقة.
nehmen|nimmt|nahm|genommen|يأخذ|Er [hat] ein Taxi [genommen].|أخذ سيارة أجرة.
geben|gibt|gab|gegeben|يعطي|Sie [hat] mir ihre Nummer [gegeben].|أعطتني رقمها.
finden|findet|fand|gefunden|يجد|Sie [hat] eine neue Wohnung [gefunden].|وجدت شقة جديدة.
helfen|hilft|half|geholfen|يساعد|Mein Nachbar [hat] mir beim Umzug [geholfen].|ساعدني جاري في الانتقال إلى البيت الجديد.
treffen|trifft|traf|getroffen|يلتقي|Ich [habe] in der Stadt eine Freundin [getroffen].|التقيتُ صديقة في المدينة.
bringen|bringt|brachte|gebracht|يُحضر|Der Kellner [hat] uns die Rechnung [gebracht].|أحضر لنا النادل الحساب.
denken|denkt|dachte|gedacht|يفكّر|Ich [habe] oft an dich [gedacht].|فكّرتُ فيكِ كثيراً.
kennen|kennt|kannte|gekannt|يعرف (شخصاً أو مكاناً)|Ich [habe] ihn schon als Kind [gekannt].|عرفتُه وهو طفل.
wissen|weiß|wusste|gewusst|يعرف (معلومة)|Das [habe] ich nicht [gewusst].|لم أكن أعرف ذلك.|p:wisste,weißte;k:gewisst,geweißt
stehen|steht|stand|gestanden|يقف|Wir [haben] lange an der Haltestelle [gestanden].|وقفنا طويلاً في الموقف.|~
sitzen|sitzt|saß|gesessen|يجلس|Wir [haben] im Garten [gesessen].|جلسنا في الحديقة.|~
liegen|liegt|lag|gelegen|يستلقي / يقع|Er [hat] den ganzen Tag im Bett [gelegen].|بقي مستلقياً في السرير طوال اليوم.|~`,
A2:`
können|kann|konnte||يستطيع|Ich [konnte] gestern nicht kommen.|لم أستطع المجيء أمس.|p:könnte,kannte
müssen|muss|musste||يجب عليه|Sie [musste] am Samstag arbeiten.|كان عليها أن تعمل يوم السبت.|p:müsste,mussde
dürfen|darf|durfte||يُسمح له|Er [durfte] als Kind nicht fernsehen.|لم يكن يُسمح له في طفولته بمشاهدة التلفاز.|p:dürfte,darfte
mögen|mag|mochte||يحبّ / يعجبه|Wir [mochten] das Essen dort sehr.|أحببنا الطعام هناك كثيراً.|p:möchte,magte
verstehen|versteht|verstand|verstanden|يفهم|Ich [habe] die Frage nicht [verstanden].|لم أفهم السؤال.
vergessen|vergisst|vergaß|vergessen|ينسى|Sie [hat] ihr Handy im Bus [vergessen].|نسيت هاتفها في الباص.
bekommen|bekommt|bekam|bekommen|يحصل على|Er [hat] zum Geburtstag ein Fahrrad [bekommen].|حصل على دراجة في عيد ميلاده.
beginnen|beginnt|begann|begonnen|يبدأ|Der Kurs [hat] pünktlich [begonnen].|بدأت الدورة في موعدها.
verlieren|verliert|verlor|verloren|يُضيع / يخسر|Ich [habe] meinen Ausweis [verloren].|أضعتُ هويتي.
gewinnen|gewinnt|gewann|gewonnen|يفوز|Unsere Mannschaft [hat] das Spiel [gewonnen].|فاز فريقنا بالمباراة.
gefallen|gefällt|gefiel|gefallen|يعجب|Der Film [hat] mir sehr [gefallen].|أعجبني الفيلم كثيراً.
unterschreiben|unterschreibt|unterschrieb|unterschrieben|يوقّع|Er [hat] den Vertrag [unterschrieben].|وقّع العقد.
singen|singt|sang|gesungen|يغنّي|Die Kinder [haben] ein Lied [gesungen].|غنّى الأطفال أغنية.
schwimmen|schwimmt|schwamm|geschwommen|يسبح|Wir [sind] über den See [geschwommen].|سبحنا إلى الجهة الأخرى من البحيرة.
springen|springt|sprang|gesprungen|يقفز|Die Katze [ist] auf den Tisch [gesprungen].|قفزت القطة على الطاولة.
fliegen|fliegt|flog|geflogen|يطير / يسافر جوّاً|Sie [ist] im Sommer nach Kairo [geflogen].|سافرت بالطائرة إلى القاهرة في الصيف.
tragen|trägt|trug|getragen|يحمل / يلبس|Er [hat] die Taschen nach oben [getragen].|حمل الحقائب إلى الأعلى.
waschen|wäscht|wusch|gewaschen|يغسل|Ich [habe] heute die Wäsche [gewaschen].|غسلتُ الملابس اليوم.
wachsen|wächst|wuchs|gewachsen|ينمو|Das Kind [ist] schnell [gewachsen].|كبر الطفل بسرعة.|p:wächste,wuchste;k:gewächst,gewuchsen
schließen|schließt|schloss|geschlossen|يُغلق|Sie [hat] das Fenster leise [geschlossen].|أغلقت النافذة بهدوء.
ziehen|zieht|zog|gezogen|يسحب / ينتقل للسكن|Sie [sind] aufs Land [gezogen].|انتقلوا للسكن في الريف.
fallen|fällt|fiel|gefallen|يسقط|Das Glas [ist] auf den Boden [gefallen].|سقط الكأس على الأرض.
halten|hält|hielt|gehalten|يتوقّف / يمسك|Der Bus [hat] vor der Schule [gehalten].|توقّف الباص أمام المدرسة.
lassen|lässt|ließ|gelassen|يترك|Ich [habe] mein Auto zu Hause [gelassen].|تركتُ سيارتي في البيت.
heißen|heißt|hieß|geheißen|يُسمّى|Früher [hat] die Straße anders [geheißen].|كان للشارع اسم آخر في الماضي.|p:hießte,heißt;k:geheißt,geheiß
rufen|ruft|rief|gerufen|ينادي|Die Mutter [hat] die Kinder zum Essen [gerufen].|نادت الأم الأطفال إلى الطعام.
tun|tut|tat|getan|يفعل|Ich [habe] mein Bestes [getan].|فعلتُ أفضل ما عندي.|p:tute,tatte;k:getut,getunen
brechen|bricht|brach|gebrochen|يكسر|Er [hat] sich das Bein [gebrochen].|كُسرت ساقه.
werfen|wirft|warf|geworfen|يرمي|Sie [hat] den Ball ins Wasser [geworfen].|رمت الكرة في الماء.
sterben|stirbt|starb|gestorben|يموت|Sein Großvater [ist] letztes Jahr [gestorben].|توفّي جدّه في السنة الماضية.
schneiden|schneidet|schnitt|geschnitten|يقطع|Ich [habe] das Brot [geschnitten].|قطعتُ الخبز.
bitten|bittet|bat|gebeten|يطلب / يرجو|Er [hat] mich um Hilfe [gebeten].|طلب مني المساعدة.
steigen|steigt|stieg|gestiegen|يصعد / يرتفع|Wir [sind] auf den Berg [gestiegen].|صعدنا إلى الجبل.
scheinen|scheint|schien|geschienen|يشرق / يبدو|Gestern [hat] den ganzen Tag die Sonne [geschienen].|أشرقت الشمس أمس طوال اليوم.|p:scheinte,schiene
nennen|nennt|nannte|genannt|يُسمّي|Sie [haben] ihre Tochter Lina [genannt].|سمّوا ابنتهم Lina.
rennen|rennt|rannte|gerannt|يركض بسرعة|Wir [sind] zum Bus [gerannt].|ركضنا إلى الباص.`,
B1:`
bieten|bietet|bot|geboten|يعرض|Die Firma [hat] ihm eine Stelle [geboten].|عرضت عليه الشركة وظيفة.
empfehlen|empfiehlt|empfahl|empfohlen|ينصح بـ|Der Arzt [hat] mir Ruhe [empfohlen].|نصحني الطبيب بالراحة.
entscheiden|entscheidet|entschied|entschieden|يقرّر|Wir [haben] uns für die Wohnung [entschieden].|قرّرنا أن نأخذ الشقة.
versprechen|verspricht|versprach|versprochen|يَعِد|Du [hast] es mir [versprochen].|لقد وعدتِني بذلك.
bestehen|besteht|bestand|bestanden|ينجح في|Er [hat] die Prüfung [bestanden].|نجح في الامتحان.
erkennen|erkennt|erkannte|erkannt|يتعرّف على|Ich [habe] dich sofort [erkannt].|عرفتُكِ فوراً.
verbringen|verbringt|verbrachte|verbracht|يقضي (وقتاً)|Wir [haben] den Sommer am Meer [verbracht].|قضينا الصيف على البحر.
erhalten|erhält|erhielt|erhalten|يتلقّى|Ich [habe] Ihre E-Mail [erhalten].|تلقّيتُ رسالتكم الإلكترونية.
unterhalten|unterhält|unterhielt|unterhalten|يتحادث (مع sich)|Wir [haben] uns gut [unterhalten].|تحدّثنا حديثاً ممتعاً.
verbinden|verbindet|verband|verbunden|يربط / يضمّد|Die Ärztin [hat] die Wunde [verbunden].|ضمّدت الطبيبة الجرح.
verschwinden|verschwindet|verschwand|verschwunden|يختفي|Meine Brille [ist] plötzlich [verschwunden].|اختفت نظارتي فجأة.
vergleichen|vergleicht|verglich|verglichen|يقارن|Ich [habe] die Preise [verglichen].|قارنتُ الأسعار.
beweisen|beweist|bewies|bewiesen|يُثبت|Sie [hat] ihren Mut [bewiesen].|أثبتت شجاعتها.
verzeihen|verzeiht|verzieh|verziehen|يسامح|Sie [hat] ihm am Ende [verziehen].|سامحته في النهاية.
vermeiden|vermeidet|vermied|vermieden|يتجنّب|Er [hat] den Streit [vermieden].|تجنّب الشجار.
besitzen|besitzt|besaß|besessen|يمتلك|Er [hat] früher ein Restaurant [besessen].|كان يمتلك مطعماً في الماضي.
betrügen|betrügt|betrog|betrogen|يخدع|Der Verkäufer [hat] uns [betrogen].|خدعنا البائع.
geschehen|es geschieht|geschah|geschehen|يحدث|Der Unfall [ist] in der Nacht [geschehen].|وقع الحادث ليلاً.
genießen|genießt|genoss|genossen|يستمتع بـ|Wir [haben] den Urlaub [genossen].|استمتعنا بالإجازة.
gießen|gießt|goss|gegossen|يسقي / يصبّ|Ich [habe] die Blumen [gegossen].|سقيتُ الأزهار.
riechen|riecht|roch|gerochen|يشمّ / تفوح رائحته|Das Essen [hat] gut [gerochen].|كانت رائحة الطعام طيّبة.
schieben|schiebt|schob|geschoben|يدفع|Wir [haben] das Auto zur Seite [geschoben].|دفعنا السيارة إلى الجانب.
lügen|lügt|log|gelogen|يكذب|Er [hat] schon wieder [gelogen].|كذب مرة أخرى.
schweigen|schweigt|schwieg|geschwiegen|يصمت|Alle [haben] lange [geschwiegen].|صمت الجميع طويلاً.
streiten|streitet|stritt|gestritten|يتشاجر|Die Brüder [haben] sich wieder [gestritten].|تشاجر الإخوة مرة أخرى.
leihen|leiht|lieh|geliehen|يُعير / يستعير|Sie [hat] mir ihr Fahrrad [geliehen].|أعارتني دراجتها.
greifen|greift|griff|gegriffen|يمدّ يده إلى / يمسك|Er [hat] nach dem Glas [gegriffen].|مدّ يده إلى الكأس.
leiden|leidet|litt|gelitten|يعاني|Sie [hat] unter dem Lärm [gelitten].|عانت من الضجيج.
stehlen|stiehlt|stahl|gestohlen|يسرق|Jemand [hat] mein Fahrrad [gestohlen].|سرق أحدهم دراجتي.
schlagen|schlägt|schlug|geschlagen|يضرب / يهزم|Sie [hat] mich im Schach [geschlagen].|هزمتني في الشطرنج.
fangen|fängt|fing|gefangen|يمسك / يصطاد|Die Katze [hat] eine Maus [gefangen].|أمسكت القطة فأراً.
laden|lädt|lud|geladen|يشحن / يحمّل|Ich [habe] mein Handy [geladen].|شحنتُ هاتفي.
messen|misst|maß|gemessen|يقيس|Die Ärztin [hat] meinen Blutdruck [gemessen].|قاست الطبيبة ضغط دمي.
raten|rät|riet|geraten|ينصح / يخمّن|Meine Ärztin [hat] mir zu mehr Sport [geraten].|نصحتني طبيبتي بمزيد من الرياضة.|p:rietete,rät;k:gerieten,gerät
treten|tritt|trat|getreten|يدوس / يخطو|Er [ist] auf meinen Fuß [getreten].|داس على قدمي.|~
sinken|sinkt|sank|gesunken|ينخفض / يغرق|Die Preise [sind] endlich [gesunken].|انخفضت الأسعار أخيراً.
klingen|klingt|klang|geklungen|يبدو (صوتاً)|Das [hat] interessant [geklungen].|بدا ذلك مثيراً للاهتمام.
brennen|brennt|brannte|gebrannt|يحترق|Das Haus [hat] die ganze Nacht [gebrannt].|احترق البيت طوال الليل.`,
B2:`
gelingen|es gelingt|gelang|gelungen|ينجح (الأمر)|Der Kuchen [ist] mir gut [gelungen].|نجحت معي الكعكة.
entstehen|entsteht|entstand|entstanden|ينشأ|Hier [ist] ein neuer Park [entstanden].|نشأت هنا حديقة جديدة.
unternehmen|unternimmt|unternahm|unternommen|يقوم بـ (نشاط)|Wir [haben] am Wochenende viel [unternommen].|قمنا بأنشطة كثيرة في عطلة نهاية الأسبوع.
vertreten|vertritt|vertrat|vertreten|ينوب عن / يمثّل|Sie [hat] ihren Kollegen [vertreten].|نابت عن زميلها.
überwinden|überwindet|überwand|überwunden|يتغلّب على|Er [hat] seine Angst [überwunden].|تغلّب على خوفه.
ergreifen|ergreift|ergriff|ergriffen|ينتهز / يمسك|Sie [hat] die Chance [ergriffen].|انتهزت الفرصة.
zwingen|zwingt|zwang|gezwungen|يُجبر|Niemand [hat] dich dazu [gezwungen].|لم يجبركِ أحد على ذلك.
gelten|gilt|galt|gegolten|يسري (قانون أو قاعدة)|Die Regel [hat] für alle [gegolten].|سرت القاعدة على الجميع.
werben|wirbt|warb|geworben|يُعلن / يروّج|Die Firma [hat] für ihr Produkt [geworben].|روّجت الشركة لمنتجها.
fressen|frisst|fraß|gefressen|يأكل (الحيوان)|Der Hund [hat] alles [gefressen].|أكل الكلب كل شيء.
graben|gräbt|grub|gegraben|يحفر|Der Hund [hat] ein Loch [gegraben].|حفر الكلب حفرة.
beißen|beißt|biss|gebissen|يعضّ|Der Hund [hat] ihn ins Bein [gebissen].|عضّه الكلب في ساقه.
reißen|reißt|riss|gerissen|يتمزّق / ينقطع|Das Seil [ist] plötzlich [gerissen].|انقطع الحبل فجأة.
streichen|streicht|strich|gestrichen|يدهن / يشطب|Wir [haben] die Wand weiß [gestrichen].|دهنّا الجدار بالأبيض.
pfeifen|pfeift|pfiff|gepfiffen|يصفّر|Der Schiedsrichter [hat] laut [gepfiffen].|صفّر الحكم بصوت عالٍ.
schreien|schreit|schrie|geschrien|يصرخ|Das Baby [hat] die ganze Nacht [geschrien].|صرخ الرضيع طوال الليل.
treiben|treibt|trieb|getrieben|يمارس (الرياضة) / يدفع|Früher [hat] sie viel Sport [getrieben].|كانت تمارس الرياضة كثيراً في الماضي.
fließen|fließt|floss|geflossen|يجري / يتدفّق|Viel Wasser [ist] durch das Tal [geflossen].|تدفّق ماء كثير عبر الوادي.
frieren|friert|fror|gefroren|يشعر بالبرد / يتجمّد|Ich [habe] im Winter oft [gefroren].|كنتُ أشعر بالبرد كثيراً في الشتاء.
biegen|biegt|bog|gebogen|يثني / ينعطف|Er [hat] den Draht [gebogen].|ثنى السلك.
kriechen|kriecht|kroch|gekrochen|يزحف|Die Schnecke [ist] über den Weg [gekrochen].|زحف الحلزون عبر الطريق.
schmelzen|schmilzt|schmolz|geschmolzen|يذوب|Das Eis [ist] in der Sonne [geschmolzen].|ذاب الجليد تحت الشمس.|p:schmilzte,schmolzte;k:geschmilzt,geschmelzen`,
C1:`
gestehen|gesteht|gestand|gestanden|يعترف|Er [hat] den Fehler [gestanden].|اعترف بالخطأ.
bestreiten|bestreitet|bestritt|bestritten|ينكر|Er [hat] die Tat [bestritten].|أنكر فعلته.
hinterlassen|hinterlässt|hinterließ|hinterlassen|يترك خلفه|Er [hat] keine Nachricht [hinterlassen].|لم يترك رسالة.
erwerben|erwirbt|erwarb|erworben|يكتسب|Sie [hat] viel Wissen [erworben].|اكتسبت معرفة واسعة.
verbergen|verbirgt|verbarg|verborgen|يُخفي|Er [hat] seine Gefühle [verborgen].|أخفى مشاعره.
entziehen|entzieht|entzog|entzogen|يسحب من (رخصة أو حقّاً)|Man [hat] ihm den Führerschein [entzogen].|سُحبت منه رخصة القيادة.
befehlen|befiehlt|befahl|befohlen|يأمر|Der Offizier [hat] den Rückzug [befohlen].|أمر الضابط بالانسحاب.
meiden|meidet|mied|gemieden|يتجنّب|Er [hat] den Kontakt lange [gemieden].|تجنّب التواصل زمناً طويلاً.
weichen|weicht|wich|gewichen|يتراجع / يفسح المجال|Die Angst [ist] der Freude [gewichen].|حلّ الفرح محلّ الخوف.|p:weichete,wichte;k:geweichen,gewicht
dringen|dringt|drang|gedrungen|ينفذ إلى|Wasser [ist] in den Keller [gedrungen].|تسرّب الماء إلى القبو.
ringen|ringt|rang|gerungen|يصارع|Sie [hat] um Worte [gerungen].|كانت تبحث عن الكلمات بصعوبة.
schwören|schwört|schwor|geschworen|يُقسم|Er [hat] ihr ewige Treue [geschworen].|أقسم لها على الوفاء الأبدي.`};
const SEP={A1:`
auf|aufstehen|ينهض|h:Ich *stehe jeden Tag um sechs Uhr [auf].=أنهض كل يوم في السادسة.|p:Am Sonntag bin ich spät [aufgestanden].=نهضتُ يوم الأحد متأخّرة.
ein|einkaufen|يتسوّق|h:Wir *kaufen am Samstag im Supermarkt [ein].=نتسوّق يوم السبت في السوبرماركت.|m:Ich muss heute noch [einkaufen].=ما زال عليّ أن أتسوّق اليوم.
an|anrufen|يتّصل بالهاتف|h:Ich *rufe dich morgen Abend [an].=أتّصل بكِ مساء الغد.|p:Gestern hat mich meine Mutter [angerufen].=اتّصلت بي أمي أمس.
fern|fernsehen|يشاهد التلفاز|h:Die Kinder *sehen am Abend [fern].=يشاهد الأطفال التلفاز مساءً.|p:Wir haben gestern lange [ferngesehen].=شاهدنا التلفاز أمس طويلاً.
an|anfangen|يبدأ|h:Der Kurs *fängt um neun Uhr [an].=تبدأ الدورة في التاسعة.|p:Der Film hat schon [angefangen].=بدأ الفيلم.
auf|aufmachen|يفتح|h:Sie *macht am Morgen das Fenster [auf].=تفتح النافذة في الصباح.|m:Kannst du bitte die Tür [aufmachen]?=هل يمكنكِ فتح الباب من فضلكِ؟
zu|zumachen|يُغلق|h:Er *macht leise die Tür [zu].=يغلق الباب بهدوء.|p:Ich habe das Fenster [zugemacht].=أغلقتُ النافذة.
an|ankommen|يصل|h:Der Zug *kommt um acht Uhr in Berlin [an].=يصل القطار إلى برلين في الثامنة.|p:Wir sind gut [angekommen].=وصلنا بالسلامة.
ab|abfahren|ينطلق|h:Der Bus *fährt in fünf Minuten [ab].=ينطلق الباص بعد خمس دقائق.|m:Der Zug soll gleich [abfahren].=من المفترض أن ينطلق القطار حالاً.
ein|einsteigen|يصعد (إلى الباص)|h:Wir *steigen am Bahnhof [ein].=نصعد في محطة القطار.|p:Sie ist in den falschen Bus [eingestiegen].=صعدت في الباص الخطأ.
aus|aussteigen|ينزل (من الباص)|h:Ich *steige an der nächsten Haltestelle [aus].=أنزل في الموقف التالي.|m:Hier müssen Sie [aussteigen].=عليكِ أن تنزلي هنا.
mit|mitkommen|يأتي مع|h:Mein Bruder *kommt heute ins Kino [mit].=يأتي أخي معنا اليوم إلى السينما.|m:Willst du [mitkommen]?=هل تريدين أن تأتي معنا؟
mit|mitbringen|يُحضر معه|h:Ich *bringe morgen einen Kuchen [mit].=أُحضر معي غداً كعكة.|p:Er hat Blumen [mitgebracht].=أحضر معه أزهاراً.
auf|aufräumen|يرتّب|h:Am Samstag *räumen wir die Wohnung [auf].=نرتّب الشقة يوم السبت.|p:Ich habe mein Zimmer [aufgeräumt].=رتّبتُ غرفتي.
an|anziehen|يلبس|h:Das Kind *zieht seine Schuhe [an].=يلبس الطفل حذاءه.|m:Du musst eine Jacke [anziehen].=عليكِ أن تلبسي سترة.`,
A2:`
ein|einladen|يدعو|h:Wir *laden am Samstag unsere Freunde [ein].=ندعو أصدقاءنا يوم السبت.|p:Sie hat mich zum Geburtstag [eingeladen].=دعتني إلى عيد ميلادها.
ab|abholen|يأتي لأخذ شخص أو شيء|h:Ich *hole dich um sechs Uhr am Bahnhof [ab].=آتي لأخذكِ من المحطة في السادسة.|n:Ich warte hier, bis du mich [abholst].=أنتظر هنا حتى تأتي لأخذي.
aus|ausgehen|يخرج للتسلية|h:Am Freitag *gehen wir mit Freunden [aus].=نخرج مع أصدقاء يوم الجمعة.|n:Er ist froh, wenn wir am Abend [ausgehen].=يفرح عندما نخرج مساءً.
an|anmelden|يسجّل|h:Ich *melde mich heute für den Kurs [an].=أسجّل اليوم في الدورة.|p:Wir haben uns schon [angemeldet].=سجّلنا في الدورة.
aus|ausfüllen|يملأ (استمارة)|h:Sie *füllt das Formular [aus] und unterschreibt es.=تملأ الاستمارة وتوقّعها.|m:Sie müssen das Formular [ausfüllen].=عليكِ أن تملئي الاستمارة.
um|umsteigen|يبدّل القطار أو الباص|h:In Köln *steigen wir in einen anderen Zug [um].=نبدّل القطار في كولونيا.|m:Muss ich in Köln [umsteigen]?=هل عليّ أن أبدّل القطار في كولونيا؟
um|umziehen|ينتقل إلى سكن آخر|h:Nächsten Monat *ziehen wir nach Hamburg [um].=ننتقل الشهر القادم إلى هامبورغ.|p:Meine Eltern sind im Mai [umgezogen].=انتقل والداي إلى سكن جديد في أيار.
an|anmachen|يشغّل|h:Er *macht im Zimmer das Licht [an].=يشعل الضوء في الغرفة.|p:Wer hat das Radio [angemacht]?=من شغّل الراديو؟
aus|ausmachen|يطفئ|h:Bitte *machen Sie Ihr Handy [aus].=أطفئي هاتفكِ من فضلكِ.|p:Ich habe den Herd [ausgemacht].=أطفأتُ الموقد.
mit|mitnehmen|يأخذ معه|h:Ich *nehme heute einen Regenschirm [mit].=آخذ معي اليوم مظلّة.|n:Es ist gut, dass du eine Jacke [mitnimmst].=جيّد أنكِ تأخذين معكِ سترة.
zurück|zurückkommen|يعود|h:Sie *kommt am Montag aus dem Urlaub [zurück].=تعود من الإجازة يوم الإثنين.|p:Er ist gestern [zurückgekommen].=عاد أمس.
zurück|zurückgeben|يُعيد (شيئاً)|h:Ich *gebe dir das Buch morgen [zurück].=أعيد إليكِ الكتاب غداً.|p:Ich habe ihm das Geld [zurückgegeben].=أعدتُ إليه المال.
kennen|kennenlernen|يتعرّف على|h:Im Kurs *lerne ich viele Leute [kennen].=أتعرّف في الدورة على ناس كثيرين.|p:Wo habt ihr euch [kennengelernt]?=أين تعارفتم؟
auf|aufwachen|يستيقظ|h:Das Baby *wacht jede Nacht [auf] und weint.=يستيقظ الرضيع كل ليلة ويبكي.|p:Ich bin um fünf Uhr [aufgewacht].=استيقظتُ في الخامسة.
ein|einschlafen|يغفو|h:Er *schläft immer vor dem Fernseher [ein].=يغفو دائماً أمام التلفاز.|n:Ich lese noch, bis ich [einschlafe].=أقرأ حتى أغفو.
aus|aussehen|يبدو (شكلاً)|h:Du *siehst heute müde [aus].=تبدين اليوم متعبة.|n:Ich frage ihn, weil er traurig [aussieht].=أسأله لأنه يبدو حزيناً.
vor|vorbereiten|يُحضّر|h:Ich *bereite am Abend das Essen [vor].=أحضّر الطعام مساءً.|p:Sie hat sich gut [vorbereitet].=استعدّت جيّداً.
statt|stattfinden|يُقام|h:Das Fest *findet am Sonntag im Park [statt].=يُقام الاحتفال يوم الأحد في الحديقة.|p:Das Konzert hat gestern [stattgefunden].=أُقيمت الحفلة الموسيقية أمس.`,
B1:`
teil|teilnehmen|يشارك|h:Viele Leute *nehmen an dem Kurs [teil].=يشارك ناس كثيرون في الدورة.|n:Ich freue mich, dass du an dem Treffen [teilnimmst].=يسعدني أنكِ تشاركين في اللقاء.
vor|vorstellen|يقدّم (شخصاً)|h:Ich *stelle dir meinen Kollegen [vor].=أقدّم لكِ زميلي.|z:Er hat vergessen, sich [vorzustellen].=نسي أن يقدّم نفسه.
auf|aufhören|يتوقّف عن|h:Er *hört im Januar mit dem Rauchen [auf].=يتوقّف عن التدخين في كانون الثاني.|z:Es ist schwer, damit [aufzuhören].=من الصعب التوقّف عن ذلك.
zu|zuhören|يصغي|h:Die Schüler *hören der Lehrerin [zu] und machen Notizen.=يصغي التلاميذ إلى المعلّمة ويدوّنون ملاحظات.|n:Ich mag es, wenn du mir [zuhörst].=أحبّ أن تصغي إليّ.
aus|ausgeben|ينفق|h:Wir *geben jeden Monat viel Geld für Essen [aus].=ننفق كل شهر مالاً كثيراً على الطعام.|p:Ich habe zu viel Geld [ausgegeben].=أنفقتُ مالاً أكثر من اللازم.
zu|zunehmen|يزداد|h:Der Verkehr *nimmt in der Stadt jedes Jahr [zu].=يزداد الازدحام في المدينة كل سنة.|n:Man sieht, dass die Arbeit [zunimmt].=يرى المرء أن العمل يزداد.
ab|abnehmen|ينقص وزنه|h:Mein Vater *nimmt langsam [ab].=ينقص وزن أبي ببطء.|p:Er hat fünf Kilo [abgenommen].=نقص وزنه خمسة كيلوغرامات.|z:Sie versucht, vor dem Sommer [abzunehmen].=تحاول أن تنقص وزنها قبل الصيف.
nach|nachdenken|يفكّر مليّاً|h:Ich *denke noch über deine Frage [nach].=ما زلتُ أفكّر في سؤالكِ.|z:Ich brauche Zeit, um [nachzudenken].=أحتاج إلى وقت لأفكّر.
vor|vorhaben|ينوي|h:Was *hast du am Wochenende [vor]?=ماذا تنوين أن تفعلي في عطلة نهاية الأسبوع؟|n:Ich weiß nicht, was er [vorhat].=لا أعرف ما الذي ينويه.
ab|absagen|يُلغي (موعداً)|h:Sie *sagt den Termin beim Zahnarzt [ab].=تلغي موعد طبيب الأسنان.|p:Er hat das Treffen [abgesagt].=ألغى اللقاء.
ab|ablehnen|يرفض|h:Die Firma *lehnt meinen Antrag [ab].=ترفض الشركة طلبي.|n:Ich verstehe nicht, warum sie das Angebot [ablehnt].=لا أفهم لماذا ترفض العرض.
an|annehmen|يقبل|h:Ich *nehme Ihre Einladung gern [an].=أقبل دعوتكم بسرور.|p:Sie hat die Stelle [angenommen].=قبلت الوظيفة.
aus|ausdrucken|يطبع|h:Ich *drucke die Fahrkarte zu Hause [aus].=أطبع التذكرة في البيت.|z:Vergiss nicht, das Ticket [auszudrucken].=لا تنسي أن تطبعي التذكرة.
herunter|herunterladen|ينزّل (ملفاً)|h:Er *lädt die App auf sein Handy [herunter].=ينزّل التطبيق على هاتفه.|p:Ich habe die Datei [heruntergeladen].=نزّلتُ الملف.
ein|einstellen|يوظّف|h:Die Firma *stellt im Herbst neue Mitarbeiter [ein].=توظّف الشركة عاملين جدداً في الخريف.|p:Man hat mich sofort [eingestellt].=وظّفوني فوراً.
weiter|weitermachen|يتابع|h:Nach der Pause *machen wir mit der Übung [weiter].=نتابع التمرين بعد الاستراحة.|z:Sie hat keine Lust, [weiterzumachen].=لا رغبة لها في المتابعة.
auf|aufgeben|يستسلم|h:Sie *gibt so schnell nicht [auf].=لا تستسلم بهذه السرعة.|z:Es ist keine Lösung, [aufzugeben].=الاستسلام ليس حلّاً.`,
B2:`
fest|feststellen|يلاحظ / يكتشف|h:Der Arzt *stellt eine Allergie [fest].=يكتشف الطبيب حساسية.|p:Man hat einen Fehler [festgestellt].=اكتُشف خطأ.
vor|vorschlagen|يقترح|h:Ich *schlage einen anderen Termin [vor].=أقترح موعداً آخر.|p:Er hat eine Lösung [vorgeschlagen].=اقترح حلّاً.
durch|durchführen|ينفّذ / يُجري|h:Die Universität *führt eine Umfrage [durch].=تُجري الجامعة استطلاعاً.|z:Es ist geplant, eine Studie [durchzuführen].=من المخطّط إجراء دراسة.
bei|beitragen|يساهم|h:Sport *trägt zur Gesundheit [bei].=تساهم الرياضة في الصحة.|n:Es ist klar, dass jeder etwas [beiträgt].=من الواضح أن كل واحد يساهم بشيء.
zu|zugeben|يعترف بـ|h:Er *gibt seinen Fehler endlich [zu].=يعترف أخيراً بخطئه.|z:Es ist nicht leicht, einen Fehler [zuzugeben].=ليس الاعتراف بالخطأ سهلاً.
auf|auffallen|يلفت النظر|h:Der Fehler *fällt niemandem [auf].=لا يلاحظ أحد الخطأ.|p:Mir ist nichts [aufgefallen].=لم ألاحظ شيئاً.
nach|nachweisen|يُثبت|h:Das Labor *weist das Virus im Blut [nach].=يُثبت المختبر وجود الفيروس في الدم.|p:Man hat ihm nichts [nachgewiesen].=لم يثبت عليه شيء.
zusammen|zusammenfassen|يلخّص|h:Sie *fasst den Text in drei Sätzen [zusammen].=تلخّص النص في ثلاث جمل.|z:Die Aufgabe ist, den Text [zusammenzufassen].=المهمّة هي تلخيص النص.
aus|ausschließen|يستبعد|h:Die Polizei *schließt einen Unfall [aus].=تستبعد الشرطة أن يكون حادثاً.|n:Ich glaube nicht, dass er das [ausschließt].=لا أظنّ أنه يستبعد ذلك.
an|anpassen|يتأقلم (مع sich)|h:Man *passt sich mit der Zeit der neuen Umgebung [an].=يتأقلم المرء مع الوقت مع المحيط الجديد.|z:Es fällt ihm schwer, sich [anzupassen].=يصعب عليه أن يتأقلم.`,
C1:`
ein|einräumen|يُقرّ بـ|h:Der Minister *räumt Fehler bei der Planung [ein].=يُقرّ الوزير بأخطاء في التخطيط.|p:Die Firma hat Probleme [eingeräumt].=أقرّت الشركة بوجود مشكلات.
hervor|hervorheben|يُبرز|h:Der Autor *hebt diesen Punkt besonders [hervor].=يُبرز الكاتب هذه النقطة خاصةً.|z:Es ist wichtig, diesen Aspekt [hervorzuheben].=من المهمّ إبراز هذا الجانب.
voraus|voraussetzen|يشترط / يفترض|h:Die Stelle *setzt gute Deutschkenntnisse [voraus].=تشترط الوظيفة معرفة جيّدة بالألمانية.|n:Man sagt, dass der Beruf viel Erfahrung [voraussetzt].=يُقال إن المهنة تشترط خبرة كبيرة.
zurück|zurückführen|يُرجع (إلى سبب)|h:Man *führt den Unfall auf das Wetter [zurück].=يُرجعون الحادث إلى الطقس.|p:Experten haben das Problem auf den Preis [zurückgeführt].=أرجع الخبراء المشكلة إلى السعر.
ein|einschränken|يقيّد|h:Das Gesetz *schränkt die Werbung für Tabak [ein].=يقيّد القانون الإعلان عن التبغ.|z:Er versucht, seinen Konsum [einzuschränken].=يحاول أن يحدّ من استهلاكه.
nach|nachvollziehen|يتفهّم / يتابع الفكرة|h:Ich *vollziehe ihren Gedanken nur schwer [nach].=أتابع فكرتها بصعوبة.|n:Ich weiß nicht, ob er das [nachvollzieht].=لا أعرف إن كان يتفهّم ذلك.`};

/* ---------- reading the lists ---------- */
const lines=s=>s.trim().split('\n'),LV=Object.keys(IRR);
const irr=LV.flatMap(lv=>lines(IRR[lv]).map(l=>{const[inf,pr,past,pp,ar,s,sa,opt='']=l.split('|'),es=pr.split(' ');
  const by=c=>{const m=opt.match(new RegExp('(?:^|;)'+c+':([^;]+)'));return m?m[1].split(','):null};
  return{lv,inf,who:es[1]?es[0]:'er',pres:es[1]||pr,past,pp,ar,s,sa,both:opt==='~',xp:by('p'),xk:by('k')}}));
const sep=LV.flatMap(lv=>lines(SEP[lv]).map(l=>{const[pre,inf,ar,...ss]=l.split('|');
  return{lv,pre,inf,ar,base:inf.slice(pre.length),s:ss.map(x=>{const m=x.match(/^([hpmnz]):(.+?)=(.+)$/);return{k:m[1],de:m[2],ar:m[3],a:m[2].match(/\[(.+?)\]/)[1]}})}}));
const IRR_BY=new Map(irr.map(v=>[v.inf,v])),SEP_BY=new Map(sep.map(v=>[v.inf,v]));
const plain=s=>s.replace(/[[\]*]/g,'');

/* ---------- wrong forms: the mistakes learners make, a regular ending on an irregular verb or the wrong vowel ---------- */
const insep=v=>/^(be|emp|ent|er|ge|ver|zer|unter|über|hinter)/.test(v.inf)&&!['geben','gehen','gelten','beißen'].includes(v.inf);
const root=v=>v.inf.replace(/en$|n$/,''),e=r=>/([td]|[^aeiouäöülrhmn][mn])$/.test(r)?'e':'';
const uniq=(right,xs)=>[...new Set(xs)].filter(x=>x&&x!==right).slice(0,2);
const wrongPast=v=>v.xp||uniq(v.past,[root(v)+e(root(v))+'te',/te$/.test(v.past)?v.pp:v.past+(/[td]$/.test(v.past)?'ete':'te'),v.pres]);
const wrongPP=v=>{if(v.xk)return v.xk;const r=root(v),weak=r+e(r)+'t';
  if(insep(v))return uniq(v.pp,[weak,'ge'+v.pp,v.past+'en']);
  return uniq(v.pp,['ge'+weak,/en$/.test(v.pp)?'ge'+v.inf:v.pp.replace(/t$/,'en'),'ge'+v.past+(/e$/.test(v.past)?'n':'en')])};
const AUX={bin:'habe',bist:'hast',ist:'hat',sind:'haben',seid:'habt'},XUA=Object.fromEntries(Object.entries(AUX).map(([a,b])=>[b,a]));
const auxOf=v=>v.pp?v.s.match(/\[(.+?)\]/)[1]:'',isSein=v=>!!AUX[auxOf(v)];
/* the vowels of the three forms: trinken – trank – getrunken is i – a – u */
const vowel=w=>(w.match(/ie|ei|au|äu|eu|[aeiouäöüy]/)||[''])[0];
const bare=(w,v)=>insep(v)?w.replace(/^(be|emp|ent|er|ge|ver|zer|unter|über|hinter)/,''):w;
const pattern=v=>!v.pp||/te$/.test(v.past)||['sein','haben','werden','tun','gehen','stehen','verstehen','bestehen','entstehen','gestehen'].includes(v.inf)?''
  :[vowel(bare(v.inf,v)),vowel(bare(v.past,v)),vowel(insep(v)?bare(v.pp,v):v.pp.replace(/^ge/,''))].join(' – ');
const three=v=>v.pp?`${v.who} ${v.pres} · ${v.who} ${v.past} · ${v.who} ${isSein(v)?'ist':'hat'} ${v.pp}`:`${v.who} ${v.pres} · ${v.who} ${v.past}`;
const why=v=>{const p=pattern(v);if(!p)return/te$/.test(v.past)&&v.inf!=='haben'?(v.pp?'فعل مختلط: يتغيّر حرف العلة، وتبقى النهاية -te و-t.':'من أفعال Modalverben: تسقط النقطتان وتبقى النهاية -te.'):'أشكال هذا الفعل خاصة، تُحفظ كما هي.';
  const like=irr.filter(x=>x!==v&&pattern(x)===p&&bare(x.inf,x)!==bare(v.inf,v)).slice(0,2).map(x=>x.inf);return`النمط: ${p}`+(like.length?`، مثل ${like.join(' و')}`:'')};

/* ---------- questions ----------
   A key is «verb|form»: p Präteritum, k Partizip II, a hat or sein; s for separable verbs. task(key,times right) returns plain data, so a
   paused round can be saved: kind choose|type|slot, sent (___ is the gap), lines [label, text], opts, right, after (shown with the answer). */
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function irrTask(v,f,n){
  const t={k:v.inf+'|'+f,verb:v.inf,ar:v.ar,after:{forms:three(v),de:plain(v.s),ar:v.sa,why:why(v)}};
  if(f==='a'){const a=auxOf(v),o=AUX[a]||XUA[a];return{...t,kind:'choose',ask:'haben أم sein؟ اختاري الفعل المساعد.',sent:v.s.replace(`[${a}]`,'___').replace(/[[\]]/g,''),sentAr:v.sa,opts:shuffle([a,o]),right:a,
    after:{...t.after,why:isSein(v)?'مع sein: أفعال الانتقال من مكان إلى آخر أو تغيّر الحالة، ومعها sein وbleiben وgeschehen.':'مع haben: معظم الأفعال، ومنها الأفعال التي لها مفعول به.'}}}
  const right=f==='p'?v.past:v.pp,typed=n>=1;
  const q=f==='p'?{ask:typed?'اكتبي الفعل في الماضي Präteritum.':'ما شكل الفعل في الماضي Präteritum؟',lines:[['heute',`${v.who} ${v.pres}`],['gestern',`${v.who} ___`]]}
    :{ask:typed?'اكتبي Partizip II.':'ما شكل Partizip II الصحيح؟',sent:v.s.replace(`[${v.pp}]`,'___').replace(/[[\]]/g,''),sentAr:v.sa};
  return{...t,...q,right,...(typed?{kind:'type'}:{kind:'choose',opts:shuffle([right,...(f==='p'?wrongPast(v):wrongPP(v))])})};
}
const SEPQ={p:['ما شكل Partizip II الصحيح؟','في Perfekt تدخل ge بين البادئة والفعل، والكل كلمة واحدة.'],m:['ما الشكل الصحيح في آخر الجملة؟','بعد فعل مثل kann أو muss أو will يأتي المصدر كاملاً في آخر الجملة، ولا ينفصل.'],
  n:['ما الشكل الصحيح في الجملة التابعة؟','في الجملة التابعة يأتي الفعل المصرّف في آخرها، فتلتصق به البادئة من جديد.'],z:['ما الشكل الصحيح مع zu؟','تدخل zu بين البادئة والفعل، والكل كلمة واحدة.']};
function sepWrong(v,s){const pre=v.pre,a=s.a;
  if(s.k==='p'){const rest=a.slice(pre.length);return/^ge/.test(rest)?['ge'+pre+rest.slice(2),pre+rest.slice(2)]:[pre+'ge'+rest,'ge'+a]}
  if(s.k==='m')return[v.base+' '+pre,pre+'zu'+v.base];
  if(s.k==='n')return[a.slice(pre.length)+' '+pre,pre+'zu'+v.base];
  return['zu '+v.inf,v.inf]}
function sepTask(v,n){
  const others=v.s.filter(s=>s.k!=='h'),s=n<1||!others.length||(n>1&&Math.random()<.4)?v.s[0]:others[Math.floor(Math.random()*others.length)];
  const t={k:v.inf+'|s',verb:v.inf,ar:v.ar,sentAr:s.ar};
  if(s.k==='h'){const m=s.de.replace(/\s*\[(.+?)\]/,' ▮').split(' '),at=m.findIndex(w=>w[0]==='▮'),end=m[at].slice(1),words=m.filter((_,i)=>i!==at);
    const mid=at<words.length;
    if(mid){const l=words.length-1,m2=words[l].match(/^(.*?)([.!?]?)$/);words[l]=m2[1];t.end=m2[2]}else t.end=end;
    return{...t,kind:'slot',ask:`أين مكان «${v.pre}»؟ اضغطي على المكان الصحيح.`,part:v.pre,words:words.map(w=>w.replace('*','')),verbAt:words.findIndex(w=>w[0]==='*'),at,
      after:{de:plain(s.de),ar:s.ar,why:mid?'البادئة في آخر جملتها، أي قبل und.':/[?]$/.test(s.de)||/^Bitte/.test(s.de)?'في السؤال والطلب أيضاً تأتي البادئة في آخر الجملة.':'في الجملة الأساسية: الفعل في المكان الثاني، والبادئة في آخر الجملة.'}}}
  return{...t,kind:'choose',ask:SEPQ[s.k][0],sent:s.de.replace(/\[.+?\]/,'___'),opts:shuffle([s.a,...sepWrong(v,s)]),right:s.a,after:{de:plain(s.de),ar:s.ar,why:SEPQ[s.k][1]}};
}
const upTo=(xs,lv)=>xs.filter(v=>LV.indexOf(v.lv)<=LV.indexOf(lv));
const formsOf=v=>v.pp?['p','k',...(v.both?[]:['a'])]:['p'];
LANG.VERBS={
  levels:LV,
  sets:[
    {id:'forms',t:'أشكال الفعل',head:'الأفعال الشاذة: الماضي وPerfekt',
      /* what may be asked; the beginners' levels start with Perfekt, Präteritum comes in B1 */
      modes:[['all','Präteritum وPerfekt'],['k','Perfekt فقط'],['p','Präteritum فقط']],mode:lv=>lv<'B1'?'k':'all',
      keys:(lv,mode)=>upTo(irr,lv).flatMap(v=>formsOf(v).filter(f=>mode==='p'?f==='p':mode==='k'?f!=='p':true).map(f=>v.inf+'|'+f)),
      /* a verb is mastered when every form was right twice in a row (the second time written), and hat or sein once */
      verbs:lv=>upTo(irr,lv).map(v=>({v:v.inf,need:formsOf(v).map(f=>[v.inf+'|'+f,f==='a'?1:2])})),
      hint:'يُحسب الفعل متقناً حين تجيبين عن كل أشكاله إجابة صحيحة مرتين متتاليتين، والثانية كتابةً.'},
    {id:'sep',t:'الأفعال المنفصلة',head:'أين يذهب الجزء المنفصل؟',
      keys:lv=>upTo(sep,lv).map(v=>v.inf+'|s'),verbs:lv=>upTo(sep,lv).map(v=>({v:v.inf,need:[[v.inf+'|s',2]]})),
      hint:'يُحسب الفعل متقناً بعد إجابتين صحيحتين متتاليتين في جملتين.',
      rules:[['الجملة الأساسية: البادئة في الآخر','Ich stehe um sechs Uhr auf.'],['بعد kann وmuss وwill: كلمة واحدة في الآخر','Ich muss um sechs Uhr aufstehen.'],['Perfekt: تدخل ge في الوسط','Ich bin um sechs Uhr aufgestanden.'],['جملة تابعة: كلمة واحدة في الآخر','… weil ich um sechs Uhr aufstehe.'],['مع zu: تدخل zu في الوسط','Es ist schwer, um sechs Uhr aufzustehen.']]}],
  task(k,n){const[w,f]=k.split('|');return f==='s'?sepTask(SEP_BY.get(w),n):irrTask(IRR_BY.get(w),f,n)},
  has(k){const[w,f]=String(k).split('|');return f==='s'?SEP_BY.has(w):IRR_BY.has(w)&&formsOf(IRR_BY.get(w)).includes(f)},
  row(w,set){const v=(set==='sep'?SEP_BY:IRR_BY).get(w);return v?{de:v.inf,ar:v.ar,forms:set==='sep'?plain(v.s[0].de):three(v)}:null},
  /* the list to read: verbs with the same change of vowels stand together, that is easier to keep than the alphabet */
  groups(lv,set){
    if(set==='sep'){const m=new Map();for(const v of upTo(sep,lv))m.set(v.pre,[...(m.get(v.pre)||[]),v.inf]);const big=[...m].filter(x=>x[1].length>1).sort((a,b)=>b[1].length-a[1].length);
      return[...big.map(([p,xs])=>({t:p+'-',de:true,xs})),{t:'بادئات أخرى',xs:[...m].filter(x=>x[1].length===1).flatMap(x=>x[1])}].filter(g=>g.xs.length)}
    const m=new Map(),rest=[],mix=[],mod=[];for(const v of upTo(irr,lv)){const p=pattern(v);if(p)m.set(p,[...(m.get(p)||[]),v.inf]);else(!v.pp?mod:/te$/.test(v.past)&&v.inf!=='haben'?mix:rest).push(v.inf)}
    const big=[...m].filter(x=>x[1].length>2).sort((a,b)=>b[1].length-a[1].length);
    return[...big.map(([p,xs])=>({t:p,de:true,xs})),{t:'مختلطة: حرف علة جديد مع -te',xs:mix},{t:'Modalverben',de:true,xs:mod},{t:'أشكال خاصة',xs:[...rest,...[...m].filter(x=>x[1].length<3).flatMap(x=>x[1])]}].filter(g=>g.xs.length)},
  /* medals in «إنجازاتي» (js/medals.js): n(times) counts, times(key) = right answers in a row; top: the one the shared medal with «جنس الكلمة» asks for */
  medals:[
    {id:'vk10',t:'10 أفعال شاذة في Perfekt',of:10,n:x=>irr.filter(v=>v.pp&&x(v.inf+'|k')>=2).length},
    {id:'v50',t:'50 فعلاً شاذاً متقناً',of:50,top:true,n:x=>LANG.VERBS.sets[0].verbs('C1').filter(v=>v.need.every(([k,n])=>x(k)>=n)).length},
    {id:'sep20',t:'20 فعلاً منفصلاً متقناً',of:20,n:x=>sep.filter(v=>x(v.inf+'|s')>=2).length}],
  all:{irr,sep,wrongPast,wrongPP,sepWrong,pattern}
};
})();
