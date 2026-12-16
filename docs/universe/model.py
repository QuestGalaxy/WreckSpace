"""WreckSpace Universe 1.1 · Python 3.9+, no dependencies.
Run in any directory. Rebuilds the two adjacent CSVs. No game save access.
Times and rewards are design inputs, not telemetry. Units are raw cubes.
"""
import csv
from pathlib import Path
from math import dist, ceil
from itertools import combinations

ROOT = Path(__file__).resolve().parent
ARMS = ["Dawn", "Reef", "Glacier", "Ember", "Veil", "Grove", "Ruins", "Crown"]
FAMILIES = ["Honey", "Reef", "Frost", "Lava", "Veil", "Grove", "Ruins", "Storm"]
NAMES = ["Cloudfall", "Selene", "Brisa", "Tala", "Orin", "Kora", "Mira", "Sol"]
HOME = ["Honeycore", "Prism Reef", "Frost Nova", "Lava Core"]
RAW = "IGKACMNQ"
PRICES = [2, 5, 6, 8, 7, 10, 14, 22]
# Guaranteed target manifest after completing all work sites, not random drops.
LOADS = dict(zip(FAMILIES, [
    (24,12,8,4,0,0,0,0), (10,6,16,8,8,0,0,0),
    (12,6,6,4,16,0,4,0), (10,6,4,4,4,12,6,2),
    (12,5,6,4,4,6,6,5), (12,6,8,8,6,4,2,2),
    (14,6,4,6,4,4,4,6), (10,6,4,4,6,8,6,4)]))
LOADS["Belt"] = (24,4,0,0,0,0,0,0)
PARTS = {"P":(4,1,0,0,0,0,0,0), "L":(0,0,3,1,0,0,0,0),
         "T":(1,0,0,0,3,0,0,0), "X":(0,0,0,0,0,2,1,1)}
# Raw or component quantities per purchase. Repeated modules spend the same
# bundle multiplied by the new level. Project kits can be staged in batches.
RECIPES = {
 "Power":"8I","Refinery":"8I","Radar":"1P 2G","Hangar":"2P 1L",
 "Lab":"3P 2L 1T", "Foundry":"2P 3L 2T 1X",
 "Cargo":"1P 2G","Scanner":"1L 2I","Magnet":"1L 1P","Shield":"1P 1T",
 "Drill":"2P 1L","Cooler":"2T 1P","Drive":"2P 1L 1X","Bay":"1P 1L 1X",
 "Pip":"3P 2L 1X","Relay":"6P 4L 2T 2X","Gate":"12P 8L 6T 4X",
 "Outpost":"20P 14L 8T 6X","Convoy":"12P 10L 8T 8X",
 "Archive":"16P 14L 10T 12X","Beacon":"24P 18L 12T 16X"}
RECIPES["Habitat"]="10I 12G 8K 9A 6C 6M 6N 2Q"
MODULES = list(RECIPES)[6:14]

def expand(name):
    result=[0]*8
    for term in RECIPES[name].split():
        code,n=term[-1],int(term[:-1])
        v=PARTS.get(code,tuple(int(k==code) for k in RAW))
        assert sum(v)>0
        result=[a+n*b for a,b in zip(result,v)]
    return result

def write(name,rows):
    with (ROOT/name).open("w",encoding="utf-8",newline="") as f:
        w=csv.writer(f,lineterminator="\n")
        w.writerows(rows)

def atlas():
    rows=[["ID","arm","system","planet","family","size","risk","x","y","z","primary","seed"]]
    for arm in range(8):
        for depth in range(8):
            system="Cloudfall" if arm==depth==0 else ARMS[arm]+" "+NAMES[depth]
            points=[]
            for p in range(4):
                idx=arm*32+depth*4+p
                family=(arm+depth*3+p)%8
                title=HOME[p] if idx<4 else system+" "+["I","II","III","IV"][p]
                size=["S","M","L","XL"][(p+arm+depth)%4]
                r=[5,8,12,18][p]+(arm*depth+p*depth)%5
                pos=[(r,0,0),(0,r,0),(-r,0,0),(0,-r,0)][p]
                points.append(pos)
                rows.append([f"{chr(65+arm)}{depth+1}-{p+1}",ARMS[arm],system,title,FAMILIES[family],
                             size,min(5,1+depth//2+p//2),*pos,"GKCMQIAN"[family],390000+idx])
            assert min((dist(a,b)-1)/1.6 for a,b in combinations(points,2))>=5
    assert len(set(r[0] for r in rows[1:]))==256
    assert len(set(r[3] for r in rows[1:]))==256
    assert len(set(r[-1] for r in rows[1:]))==256
    write("aurora.csv",rows)
    return rows[1:]

# minutes, activity, manifest, purchases completed at delivery.
def schedule():
    yield 5,"İlk enerji","Belt","Power Refinery Radar"
    yield 30,"Honeycore","Honey","Hangar Cargo"
    yield 40,"Prism Reef","Reef","Lab Scanner Magnet"
    yield 48,"Frost Nova","Frost","Shield Cooler"
    yield 57,"Lava Core","Lava","Foundry Bay"
    # Each phase includes return, surface play and station work.
    for hours,missions,cycle,orders in [
        (7,9,"HLHFRLHRL",{1:"Drill",2:"Drive",3:"Pip",6:"Relay",9:"Cargo Scanner"}),
        (15,18,"HLFRLHRFL",{4:"Drive Magnet",8:"Shield Cooler",12:"Bay Drill",18:"Gate"}),
        (25,30,"VHGLURFSLH",{5:"Cargo Scanner",10:"Drive Magnet",15:"Shield Cooler",20:"Bay Drill",30:"Outpost"}),
        (25,30,"HLSVURGHFL",{5:"Relay",10:"Cargo Scanner",15:"Drive Magnet",20:"Shield Cooler",25:"Bay Drill",30:"Convoy Archive"}),
        (25,30,"HVGLRSUFHL",{6:"Cargo Scanner",12:"Drive Magnet",18:"Shield Cooler",24:"Bay Drill",30:"Beacon"})]:
        for j in range(1,missions+1):
            fam=FAMILIES["HRFLVGUS".index(cycle[(j-1)%len(cycle)])]
            yield hours*60//missions+(j<=hours*60%missions),"Sefer",fam,orders.get(j,"")

def route(planets, j, fam, ranks, visits, minutes):
    # Round trip from Haven via the inner ring, without boosts.
    if fam=="Belt":
        return "A1-Belt",0,60,85,155
    drive=ranks.get("Drive",0)
    speed=1+0.45*drive/(drive+4)
    candidates=[]
    for row in planets:
        address=row[0]
        depth=int(address[1])
        if row[4]!=fam or depth>2:continue
        arm=ord(address[0])-65
        jumps=min(arm,8-arm)+depth-1
        if jumps and not ranks.get("Gate"):continue
        if j in (33,35,37) and not address.startswith("A2"):continue
        if j==40 and not address.startswith("H1"):continue
        flight=ceil(120*dist(row[7:10],(0,0,0))/speed+180*jumps)
        surface=60*minutes-flight-240
        if surface>=480:
            candidates.append((visits.get(address,0),flight,address,jumps,surface))
    assert candidates,(j,fam)
    _,flight,address,jumps,surface=min(candidates)
    visits[address]=visits.get(address,0)+1
    return address,jumps,flight,240,surface

def ledger(planets):
    visits={}
    bank=[0]*8
    ranks={}
    elapsed=0
    rows=[["trip","min","elapsed","activity","family","order","capacity","credits_equivalent"]+
          [k+"_"+m for k in ["in","paid","bank"] for m in RAW]+["destination","jumps_one_way","flight_sec","base_sec","field_sec"]]
    for j,(minutes,task,fam,order) in enumerate(schedule(),1):
        minutes+={6:-5,7:5,37:5,38:-5}.get(j,0)
        elapsed+=minutes
        capacity=80+10*ranks.get("Cargo",0)
        load=LOADS[fam]
        assert sum(load)<=capacity and (sum(load)==48 or fam=="Belt")
        timing=route(planets,j,fam,ranks,visits,minutes)
        assert sum(timing[2:])==60*minutes
        paid=[0]*8
        if j in (62,92,122):
            order += " Habitat*"+str({62:16,92:14,122:12}[j])
        for token in order.split():
            name,_,qty=token.partition("*")
            rank=ranks.get(name,0)+1
            ranks[name]=rank
            paid=[a+b*(rank if name in MODULES else int(qty or 1)) for a,b in zip(paid,expand(name))]
        bank=[a+b-c for a,b,c in zip(bank,load,paid)]
        assert min(bank)>=0,(j,order,bank)
        rows.append([j,minutes,elapsed,task,fam,order,capacity,sum(a*b for a,b in zip(PRICES,bank)),*load,*paid,*bank,*timing])
        if elapsed in (5,35,75,123,180,600,1500,3000,4500,6000):print(j,elapsed,bank,sum(bank))
    assert elapsed==6000 and all(ranks[n]==5 for n in MODULES)
    print("Unique planets",len(visits),"field time min",min(r[-1] for r in rows[2:]))
    assert sum(sum(row[16:24]) for row in rows[1:])+sum(bank)==sum(sum(row[8:16]) for row in rows[1:])
    write("economy-100h.csv",rows)
def check_reserve_example():
    # GDD 17. Replay a saved event stream, including a duplicate drone report.
    lots = {"vein": 16}
    seen = set()
    for event, source, result in [
        ("split", "vein", {"left": 7, "right": 5, "loose": 4}),
        ("collect", "loose", {"cargo": 3, "last": 1}),
        ("break", "last", {"spent": 1}),
        ("collect", "loose", {"cargo": 3, "last": 1}),
    ]:
        if event in seen:
            continue
        amount = lots.pop(source)
        assert sum(result.values()) == amount and lots.keys().isdisjoint(result)
        lots.update(result)
        seen.add(event)
        assert sum(lots.values()) == 16
    assert lots == {"left": 7, "right": 5, "cargo": 3, "spent": 1}

if __name__=="__main__":
    check_reserve_example()
    ledger(atlas())
