"""Work out which artists are named on a Hot 100 credit.

"Rihanna Featuring Drake" names two artists; "Simon & Garfunkel" names one act.
Words such as "Featuring" always separate artists. Ambiguous joiners ("&", "and",
commas, "/", "+", "or") separate them only when the names also chart on their own,
apart from the acts listed in ACTS. Run with --review to print every split.
"""
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"

# Duos and bands whose names look like a list of artists who also chart separately.
ACTS = {
    "Simon & Garfunkel", "Earth, Wind & Fire", "K-Ci & JoJo", "Dan + Shay", "Sonny & Cher",
    "Ike & Tina Turner", "Donny & Marie Osmond", "KC And The Sunshine Band", "Brooks & Dunn",
    "Florence + The Machine", "Hootie & The Blowfish", "King Gizzard & The Lizard Wizard",
    "Harold Melvin And The Blue Notes", "Love And Rockets", "Love And Theft", "Love And Kisses",
    "Love And Money", "Angels & Airwaves", "The Heart & Soul Orchestra", "Rosie And The Originals",
    "Gabriel And The Angels", "James & Bobby Purify", "Bob & Doug McKenzie", "Cherie & Marie Currie",
    "Travis & Bob", "Emerson, Lake & Palmer", "Emerson, Lake & Powell", "Dino, Desi & Billy",
    "M/A/R/R/S", "Nice & Smooth", "Mickey & Sylvia", "Bell & James", "Jon & Vangelis", "Bob And Earl",
    "She & Him", "Jon & Robin And The In Crowd", "Trina & Tamara", "Desmond Child And Rouge",
    "Wendy And Lisa", "Jowell & Randy", "Tony And Joe", "Hodges, James And Smith", "The Fun And Games",
    "Cotton, Lloyd & Christian", "Delaney & Bonnie & Friends", "Johnnie & Joe", "Jim and Monica",
    "Cathy & Joe", "Ray And Bob", "David & David", "Rufus & Carla", "Derek & The Dominos",
    "C.J. & Company", "Flash And The Pan", "M + M", "Little Caesar and The Romans",
    "Little Caesar And The Consuls", "Macklemore & Ryan Lewis", "Genius/GZA", "Do Or Die",
    "Dead Or Alive", "Tyler, The Creator", "Seals & Crofts", "Zion & Lennox", "Eric B. & Rakim",
    "Cheech & Chong", "Steve & Eydie", "Tegan And Sara", "BeBe & CeCe Winans", "Timbaland & Magoo",
    "Young T & Bugsey", "Rakim & Ken-Y", "Pratt & McClain", "Eightball & MJG", "Milo & Otis",
    "Tones And I", "Dexter And The Moonrocks", "John & Ernest", "Jon & Robin", "Inez & Charlie Foxx",
    "Bart & Homer", "Spencer & Spencer", "Ecstasy, Passion & Pain", "The Mamas & The Papas",
    "Peaches & Herb", "Sam & Dave", "Jan & Dean", "Peter And Gordon", "Marilyn McCoo & Billy Davis, Jr.",
    "England Dan & John Ford Coley", "Crosby, Stills & Nash", "Crosby, Stills, Nash & Young",
}

# Other names for the same artist: spelling changes, nicknames and renames only.
# Related but different lineups (Jackson 5 and The Jacksons, Wings) stay separate.
ALIASES = {
    "Ye": "Kanye West", "Snoop Doggy Dogg": "Snoop Dogg", "John Cougar": "John Mellencamp",
    "John Cougar Mellencamp": "John Mellencamp", "Puff Daddy": "Diddy", "P. Diddy": "Diddy",
    "Puff Daddy & The Family": "Diddy", "Janet": "Janet Jackson", "Little Stevie Wonder": "Stevie Wonder",
    "Rick Nelson": "Ricky Nelson", "Lady Antebellum": "Lady A", "The Young Rascals": "The Rascals",
    "Lil Bow Wow": "Bow Wow", "mgk": "Machine Gun Kelly", "Tupac": "2Pac", "Notorious B.I.G.": "The Notorious B.I.G.",
    "Dionne Warwicke": "Dionne Warwick", "Dionne & Friends": "Dionne Warwick", "Dionne": "Dionne Warwick",
    "Wham! U.K.": "Wham!", "Beyonce Knowles": "Beyonce", "John Ono Lennon": "John Lennon",
    "Herb Alpert's Tijuana Brass": "Herb Alpert", "Bill \"Smokey\" Robinson": "Smokey Robinson",
    "Missy \"Misdemeanor\" Elliott": "Missy Elliott", "Young Jeezy": "Jeezy", "Pharrell": "Pharrell Williams",
    "Baby": "Birdman", "DJ Mustard": "Mustard", "BLEU": "Yung Bleu", "Roger": "Roger Troutman",
    "Jermaine \"JD\" Dupri": "Jermaine Dupri", "Dion (Di Muci)": "Dion", "Dion Di Muci": "Dion",
    "Charli \"Chuck\" Baltimore": "Charli Baltimore", "M0": "MO", "YoungBoy Never Brok Again": "YoungBoy Never Broke Again",
    "Dennis Yost And The Classics IV": "Classics IV", "Martha Reeves & The Vandellas": "Martha & The Vandellas",
    "Five Stairsteps & Cubie": "The 5 Stairsteps", "5 Stairsteps and Cubie": "The 5 Stairsteps",
    "Five Stairsteps": "The 5 Stairsteps", "5 Stairsteps": "The 5 Stairsteps", "Lisa Lisa And Clult Jam": "Lisa Lisa And Cult Jam",
    "Kesha": "Kesha", "Jay-Z": "Jay-Z", "'N Sync": "'N Sync", "Diddy - Dirty Money": "Diddy - Dirty Money",
}

# Different artists whose names would otherwise match.
DISTINCT = {"the nightcrawlers", "the king pins"}

# Credits that no rule reads correctly. Several name a backing band that shares its
# name with an unrelated charting group, so only the lead artist is counted.
OVERRIDES = {
    "Cliff Richard And The Drifters": ["Cliff Richard"],
    "Tommy Sands And The Raiders": ["Tommy Sands"],
    "Bobby Vee And The Strangers": ["Bobby Vee"],
    "Merle Haggard And The Strangers": ["Merle Haggard"],
    "Duane Eddy And The Rebels": ["Duane Eddy"],
    "Duane Eddy His Twangy Guitar And The Rebels": ["Duane Eddy"],
    "Bing Crosby & The Andrews Sisters": ["Bing Crosby", "The Andrews Sisters"],
    "Eric Burdon & The Animals": ["The Animals", "Eric Burdon"],
    "Paul & Linda McCartney": ["Paul McCartney", "Linda McCartney"],
    "David & Jimmy Ruffin": ["David Ruffin", "Jimmy Ruffin"],
    "Waylon & Willie": ["Waylon Jennings", "Willie Nelson"],
    "Kenny Loggins With Jim Messina": ["Loggins & Messina"],
    "Gerald Levert & Eddie Levert, Sr.": ["Gerald Levert", "Eddie Levert"],
    "Bobby Womack & Peace": ["Bobby Womack"],
    "Ian Whitcomb And Bluesville": ["Ian Whitcomb"],
    "The Falcons & Band (Ohio Untouchables)": ["The Falcons"],
    "Big Jay McNeely And Band": ["Big Jay McNeely"],
    "The Raelets/Ray Charles Orchestra": ["The Raelets", "Ray Charles"],
    "John Williams/\"Jaws\" Soundtrack": ["John Williams"],
    "Marvin Hamlisch/\"The Sting\"": ["Marvin Hamlisch"],
    "Mitch Miller and his \"Sing Along With Mitch\" Chorus": ["Mitch Miller"],
    "Mitch Miller and his Orchestra and Chorus": ["Mitch Miller"],
    "John Travolta & Olivia Newton-John & Cast": ["John Travolta", "Olivia Newton-John"],
    "John Lennon Plastic Ono Band": ["John Lennon", "Plastic Ono Band"],
    "John Lennon/Plastic Ono Band Yoko Ono/Plastic Ono Band": ["John Lennon", "Plastic Ono Band", "Yoko Ono"],
    "John & Yoko/The Plastic Ono Band With The Harlem Community Choir":
        ["John Lennon", "Yoko Ono", "Plastic Ono Band", "The Harlem Community Choir"],
    "The 4 Seasons Featuring the \"Sound of Frankie Valli\"": ["The 4 Seasons", "Frankie Valli"],
    "Sylvia And The Moments": ["Sylvia (r&b)", "The Moments"],
    "Silk Sonic (Bruno Mars & Anderson .Paak)": ["Silk Sonic", "Bruno Mars", "Anderson .Paak"],
    "Silk Sonic (Bruno Mars & Anderson .Paak) With Thundercat & Bootsy Collins":
        ["Silk Sonic", "Bruno Mars", "Anderson .Paak", "Thundercat", "Bootsy Collins"],
    "HUNTR/X: EJAE, Audrey Nuna & REI AMI": ["HUNTR/X", "EJAE", "Audrey Nuna", "REI AMI"],
    "Saja Boys: Andrew Choi, Neckwav, Danny Chung, Kevin Woo & samUIL Lee":
        ["Saja Boys", "Andrew Choi", "Neckwav", "Danny Chung", "Kevin Woo", "samUIL Lee"],
    "Stars On 54: Ultra Nate, Amber, Jocelyn Enriquez": ["Stars On 54", "Ultra Nate", "Amber", "Jocelyn Enriquez"],
    "Three The... G. Dep, P. Diddy & Black Rob": ["G. Dep", "Diddy", "Black Rob"],
    "Labrinth, Sia & Diplo Present... LSD": ["LSD", "Labrinth", "Sia", "Diplo"],
    "Drake Feauring Future & Molly Santana": ["Drake", "Future", "Molly Santana"],
    "Bad Bunny, Jowell & Randy & Nengo Flow": ["Bad Bunny", "Jowell & Randy", "Nengo Flow"],
    "BLACKstreet With Special Guests Ol' Dirty Bastard & Slash": ["BLACKstreet", "Ol' Dirty Bastard", "Slash"],
    "Ol Skool [Featuring Keith Sweat & Xscape]": ["Ol Skool", "Keith Sweat", "Xscape"],
    "Jay Z Kanye West": ["Jay-Z", "Kanye West"],
    "Kanye West Jay Z": ["Kanye West", "Jay-Z"],
    "Pusha T Kanye West": ["Pusha T", "Kanye West"],
    "Mos Def & Kweli Are Black Star": ["Black Star", "Mos Def", "Talib Kweli"],
}

STRONG = re.compile(
    r"\s*[(]?\b(?:(?:a )?duet with|co-starring|starring|featuring:?|feauring|featauring|feat\b\.?|ft\b\.?|introducing|presents|with|w/|vs\b\.?)\s+"
    r"|(?<=\S)\s+x\s+(?=\S)", re.I)
WEAK = re.compile(r"\s*,(?!\s*(?:jr|sr|inc|ltd|etc)\b)\s*(?:&\s+|and\s+)?|\s+(?:&|and|\+|or)\s+|\s*/\s*", re.I)
BACKING = re.compile(r"^(?:the|band|cast|his|her|their|orchestra|orch\.?|chorus|friends|family|company|co\.?)\b", re.I)


def key(name):
    """Compare names without case, accents, punctuation or a leading 'The'."""
    if name.casefold() in DISTINCT:
        return name.casefold()
    text = unicodedata.normalize("NFKD", name.casefold().replace("$", "s"))
    text = "".join(char for char in text if not unicodedata.combining(char))
    text = re.sub(r"\s+(?:&|\+)\s+", " and ", text)
    text = re.sub(r"[^\w]+", "", re.sub(r"^the\s+", "", text))
    return text or name.casefold()


class Splitter:
    def __init__(self, credits):
        self.acts = {key(name) for name in ACTS}
        self.aliases = {key(old): new for old, new in ALIASES.items()}
        self.overrides = {name.casefold(): artists for name, artists in OVERRIDES.items()}
        self.known = {key(credit) for credit in credits if len(self.strong(credit)) == 1 and not WEAK.search(credit)}
        self.known |= set(self.aliases)
        # Guests who never chart alone still count as known names elsewhere.
        self.known |= {key(part) for credit in credits for part in self.strong(credit)[1:] if not WEAK.search(part)}

    @staticmethod
    def strong(credit):
        # Protect names in which X is part of the artist, not a joiner.
        text = re.sub(r"\b(Lil Nas|Mia) X\b", r"\1_X", credit)
        text = re.sub(r"^\W\$: ", "", text)  # Kanye West and Ty Dolla $ign's duo name
        text = re.sub(r"\bX Ambassadors", "X_Ambassadors", text)
        parts = [part.replace("_X", " X").replace("X_", "X ") for part in STRONG.split(text)]
        return [clean(part) for part in parts if clean(part)]

    def segment(self, piece, listed):
        """Split one piece on ambiguous joiners. `listed` marks a guest list."""
        if key(piece) in self.acts or not WEAK.search(piece):
            return [piece]
        if key(piece) in self.aliases:
            return [piece]
        joints = list(WEAK.finditer(piece))
        # Take the longest protected act at either end, then deal with the rest.
        for joint in reversed(joints):
            head, tail = piece[:joint.start()], piece[joint.end():]
            if WEAK.search(head) and key(head) in self.acts:
                return [head, *self.segment(tail, listed)]
        for joint in joints:
            head, tail = piece[:joint.start()], piece[joint.end():]
            if WEAK.search(tail) and key(tail) in self.acts:
                return [*self.segment(head, listed), tail]
        parts = [part for part in WEAK.split(piece) if part]
        known = [key(part) in self.known for part in parts]
        if all(known):
            return parts
        if len(parts) == 2 and BACKING.match(parts[1]):
            return parts[:1] if known[0] else [piece]
        if any(known) or (listed and len(parts) > 2):
            return [part for part, found in zip(parts, known) if found or part.casefold() != "cast"]
        return [piece]

    def split(self, credit):
        if key(credit) in self.aliases:
            return [self.aliases[key(credit)]]
        if credit.casefold() in self.overrides:
            return self.overrides[credit.casefold()]
        names = []
        for index, piece in enumerate(self.strong(credit)):
            names.extend(self.segment(piece, index > 0))
        result = []
        for name in map(clean, names):
            name = self.aliases.get(key(name), name)
            if name and key(name) not in map(key, result):
                result.append(name)
        return result


def clean(name):
    name = re.sub(r"\s+(?:or|and|&)$", "", name.strip(" ,&"), flags=re.I)
    if name.count("(") < name.count(")"):
        name = name.rstrip(")")
    if name.count("(") > name.count(")"):
        name = name.rstrip("( ") if name.endswith("(") else name + ")"
    return name.strip()


def chart_credits():
    """Return each credit as printed with the number of chart rows it holds."""
    rows = Counter()
    for year in json.loads((DATA / "overview.json").read_text(encoding="utf-8"))["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        for chart in charts["weeks"].values():
            rows.update(charts["tracks"][track_id][1] for _, track_id in chart)
    return rows


class Counting:
    """Map a printed credit to the (key, display name) pairs that earn its weeks."""

    def __init__(self, exact=False):
        self.exact = exact
        self.suffix = "-exact" if exact else ""
        self.cache = {}
        if exact:
            return
        self.rows = chart_credits()
        self.splitter = Splitter(self.rows)
        spellings = Counter()
        for credit, count in self.rows.items():
            for name in self.splitter.split(credit):
                spellings[name] += count
        self.names = {}
        for name, _ in spellings.most_common():
            self.names.setdefault(key(name), name)
        self.names.update({key(name): name for name in ALIASES.values() if key(name) in self.names})

    def artists(self, credit):
        if self.exact:
            return [(credit.casefold(), credit)]
        if credit not in self.cache:
            keys = dict.fromkeys(key(name) for name in self.splitter.split(credit))
            self.cache[credit] = [(item, self.names[item]) for item in keys]
        return self.cache[credit]

    def labels(self, credit):
        """Pair each artist with the text that names them on the credit, if present."""
        pairs = []
        for item, name in self.artists(credit):
            forms = [name, *(old for old, new in ALIASES.items() if key(new) == item)]
            forms += [piece for piece in re.split(r"\s*(?:,|&|\(|\)|/|\+|:|\b(?:and|x|or|with|featuring|feat\.?)\b)\s*", credit, flags=re.I)
                      if piece and key(piece) == item]
            found = [match for form in sorted(forms, key=len, reverse=True)
                     if (match := re.search(r"(?<!\w)" + re.escape(form) + r"(?!\w)", credit, re.I))]
            pairs.append([found[0].group() if found else None, name])
        return pairs


def build():
    """Write the credit lookup and the decade leaders used by the site."""
    counting = Counting()
    credits = {}
    for credit in counting.rows:
        pairs = counting.labels(credit)
        if len(pairs) > 1 or pairs[0][1].casefold() != credit.casefold():
            credits[credit.casefold()] = pairs
    decades = {}
    for year in json.loads((DATA / "overview.json").read_text(encoding="utf-8"))["years"]:
        charts = json.loads((DATA / f"{year}.json").read_text(encoding="utf-8"))
        weeks = decades.setdefault(year // 10 * 10, Counter())
        for chart in charts["weeks"].values():
            weeks.update({name for rank, track_id in chart if rank == 1
                          for _, name in counting.artists(charts["tracks"][track_id][1])})
    leaders = {decade: sorted(weeks.items(), key=lambda item: (-item[1], item[0].casefold()))[:12]
               for decade, weeks in decades.items()}
    (DATA / "artist-credits.json").write_text(
        json.dumps({"decades": leaders, "credits": credits}, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8")


def review():
    rows = chart_credits()
    splitter = Splitter(rows)
    for credit, count in rows.most_common():
        if WEAK.search(credit) or STRONG.search(credit):
            print(count, credit, "=>", " | ".join(splitter.split(credit)), sep="\t")


if __name__ == "__main__":
    review() if "--review" in sys.argv else build()
