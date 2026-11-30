import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
d=json.load(open(os.path.join(HERE,'workbook-data.json'))); D=d['data']; S=D['sources']
wb=Workbook()
H=Font(bold=True); F=PatternFill('solid',fgColor='EEF1F4')
def sheet(name, headers, rows, widths=None):
    ws=wb.create_sheet(name)
    ws.append(headers)
    for c in ws[1]: c.font=H; c.fill=F
    for r in rows: ws.append(r)
    ws.freeze_panes='A2'
    for i,h in enumerate(headers):
        col=ws.cell(row=1,column=i+1).column_letter
        ws.column_dimensions[col].width=(widths[i] if widths else max(12,min(60,len(str(h))+4)))
    return ws
ws=wb.active; ws.title='Read me'
for line in ["Right of Way: data workbook (generated from the game's data files, 2026-11-30)",
 "Every baseline number cites a source key (see Sources). 'est' marks an estimate, with its reasoning in the note.",
 "Calibrated columns (B0, yield, cost) are computed by the engine at game start so each business line reproduces its FY26 result.",
 "FY26 rider scale applied to FY25 route ridership: %.4f. Effective Section 209 state share of net cost: %.3f." % (d['scale'], d['stateShare0']),
 "Edit the .js data files, not this workbook; regenerate it with tools/build-workbook (see README)."]:
    ws.append([line])
ws.column_dimensions['A'].width=120
sheet('Routes',['id','Route','Line','In service','Sponsor','Hosts (share of route-miles)','Run miles','Round trips/day','Round trips behind FY25','FY25 riders','Annual override','FY26 base riders (calibrated)','OTP FY26 Q1','OTP FY26 Q2','Base OTP','Revenue per rider $ (calibrated)','Annual revenue $M (calibrated)','Annual cost $M (calibrated)','Season shares Q1/Q2/Q3/Q4','Season source','Note'],
  [[r['id'],r['name'],r['line'],'yes' if r['active'] else 'restorable',r['sponsor'] or '',r['hosts'],r['miles'],r['rt'],r['rt0'],r['riders25'],r['annualOverride'],r['B0'],r['otpQ1'],r['otpQ2'],r['otp0'],r['y0'],r['revenue0'],r['cost0'],r['season'],r['seasonNote'],r['note']] for r in d['routes']],
  [18,34,6,10,26,34,9,9,9,11,10,12,8,8,8,10,10,10,26,60,70])
ws=wb['Routes']; ws.append([]); ws.append(['Sources: riders fy25-ridership; OTP fra-fy26q2; miles, frequency, hosts timetable (approximate); revenue and cost calibrated to eno-fy26-budget line totals.'])
L=D['lines']
sheet('Lines',['Line','FY26 revenue $M','FY26 expense $M (scaled)','State payments $M','Result $M'],
  [[v['name'],v['revenue'],v['expense'],v.get('statePayments',''),round(v['revenue']-v['expense'],1)] for k,v in L.items() if k!='src'],[28,16,20,16,12])
ws=wb['Lines']; ws.append([])
for k,v in L['src'].items(): ws.append([k,v[0],v[1]])
F2=D['funding']
rows=[['NEC grant (annual)',F2['necGrantAnnual']]+F2['src']['necGrantAnnual'],['National Network grant (annual)',F2['nnGrantAnnual']]+F2['src']['nnGrantAnnual'],['IIJA carryover',F2['iijaCarryover']]+F2['src']['iijaCarryover'],['IIJA draw cap per quarter',F2['iijaQuarterlyDrawCap']]+F2['src']['iijaQuarterlyDrawCap'],['Working-capital reserve',F2['reserve']]+F2['src']['reserve']]
for g in F2['lockedGrants']: rows.append([g['name'],g['amount']]+F2['src']['lockedGrants'])
for o in F2['fy27Outcomes']: rows.append(['FY27 outcome: '+o['label']+' (p=%.2f)'%o['p'],'NEC %d / NN %d'%(o['nec'],o['nn'])]+F2['src']['fy27Outcomes'])
sheet('Funding',['Item','$M','Source','Note'],rows,[44,16,18,90])
rows=[]
for pool in D['fleet']:
    for pt in pool['parts']:
        rows.append([pool['name'],pt['name'],pt['units'],pt.get('target',''),pt.get('perQuarter',''),pt['age'],pt['avail'],pt.get('seats','')])
ws=sheet('Fleet',['Pool','Part','Units','Target','Deliveries/qtr','Age (yrs)','Base availability','Seats'],rows,[36,52,8,8,12,9,14,8])
ws.append([])
for k,v in D['fleetSrc'].items(): ws.append([k,v[0],v[1]])
ws=sheet('Workforce',['Craft','Staff','Required','Lag (qtrs)','Cost per head per qtr $k'],[[c['name'],c['staff'],c['required'],c['lag'],c['costPerHeadQ']] for c in D['workforce']],[36,10,10,10,20])
ws.append([])
for k,v in D['workforceSrc'].items(): ws.append([k,v[0],v[1]])
ws=sheet('Megaprojects',['Project','Budget $M','Spent to date $M','Need per qtr $M','SOGR gain','NEC delay cut'],[[m['name'],m['budget'],m['spent'],m['quarterNeed'],m['benefit']['sogr'],m['benefit']['necDelay']] for m in D['megaprojects']],[34,12,14,14,10,12])
ws.append([]); ws.append(['all']+D['megaprojectsSrc']['all'])
ws=sheet('Capital FY25',['Category','FY25 spend $M','NEC money only'],[[c['name'],c['fy25'],'yes' if c['necOnly'] else ''] for c in D['capitalCategories']],[30,14,14])
ws.append([]); ws.append(['fy25']+D['capitalSrc']['fy25'])
ws=sheet('Stakeholders',['Group','Starting standing'],[[m['name'],m['start']] for m in D['stakeholders']],[36,16])
ws.append([]); ws.append(['start']+D['stakeholdersSrc']['start'])
R=d['routes']
ld=[r for r in R if r['line']=='LD']
sheet('LD consists',['Route','In service','Equipment','Allowed','Coaches','Sleepers','Other cars','Sleeper share of riders %','Coach revenue per rider $','Sleeper revenue per rider $'],
  [[r['name'],'yes' if r['active'] else 'restorable',r['family'],', '.join(next(x for x in D['routes']+D['restorable'] if x['id']==r['id'])['families']),r['coaches'],r['sleepers'],r['support'],r['slShare'],r['coachYield'],r['slYield']] for r in ld],[26,12,10,16,9,9,10,14,14,14])
sheet('Compatibility',['Equipment','Runs on','Cannot run on','Why'],[[c['equipment'],c['where'],c['not'],c['why']] for c in D['compat']],[34,50,50,80])
sheet('Track capacity',['Route','Line','Round trips now','Ceiling without a deal','Deal with','Chance %','Quarters','Cost of +1 (or daily) $M','Amtrak share $M'],
  [[r['name'],r['line'],r['rt'],r['slotCap'],r['deal']['who'],r['deal']['chance'],r['deal']['lag'],r['deal']['cost'],r['deal']['amtrak']] for r in R],[30,6,12,16,30,9,9,18,14])
sheet('Stopgap cars',['Option','Up front $M/car','Per quarter $M/car','Lag (qtrs)','Life (qtrs)','Availability','Fare discount','Max cars'],
  [[k['name'],k['upfrontPerCar'],k['perCarQ'],k['lagQ'],k['lifeQ'] or 'permanent',k['avail'],k['yieldPenalty'],k['maxCars']] for k in D['stopgap']['kinds'].values()],[30,14,16,10,10,12,12,10])
sheet('Programs',['Program','Group','Cost $M','Kind','Political capital','Chance','Lag','Ramp','Hold','Half-life','Effects'],
  [[p['name'],p['group'],p['cost'],p['kind'],p['pc'],p.get('chance',''),p['lagQ'],p['rampQ'],p['holdQ'] if p['holdQ']<99 else 'lasts',p['halfLifeQ'] or '',
    '; '.join(((','.join(e.get('routes',[])+e.get('lines',[])) or 'all')+(' '+e['segment'] if e.get('segment') else '')+(' riders +%.1f%%'%(100*e['riders']) if e.get('riders') else '')+(' yield %+.1f%%'%(100*e['yield']) if e.get('yield') else '')) for e in p['effects'])+(' ; ancillary +$%sM/qtr'%p['ancillaryQ'] if p.get('ancillaryQ') else '')] for p in D['programs']],[40,14,9,9,10,9,6,6,6,9,80])
def units(o): return sum(m['units'] for m in o['multi']) if o.get('multi') else o['units']
sheet('Orders',['Order','Units','$M each','Total $M','First delivery (qtrs)','Per quarter','Note'],
  [[o['name'],units(o),o['costPer'],units(o)*o['costPer'],o['firstQ'],o['perQ'],o['describe']] for o in D['orders'].values()],[56,8,9,10,18,11,90])
sheet('Executives',['Post','Effect'],[[e['title'],e['effect']] for e in D['executives']],[44,70])
L=D['labor']
sheet('Labor',['Item','Value'],[['Talks open (turn)',L['openTurn']],['Union opening ask, % a year',100*L['unionAsk']],['Baseline wage growth, % a year',100*L['baseWage']],['Offers, % a year',', '.join('%.1f'%(100*w) for w in L['offers'])],['Base chance of a deal',L['baseChance']],['Quarters before an emergency board',L['pebAfterQ']],['Contract length (quarters)',L['contractQ']]]+[[ 'Work rules: '+v['name'],'crews %.0f%% lower, chance %+.0f%%'%(100*v['crewCut'],100*v['chance'])] for v in L['workRules'].values()],[40,50])
sheet('Playbook',['Option','OTP points per incident','Trips cancelled','Riders lost','$M per incident','Rider meter','What it does'],
  [[v['name'],v['otp'],v['cancel'],v['riders'],v['costPer'],v['meter'],v['describe']] for v in D['playbook']['options'].values()],[30,12,12,10,12,10,90])
srcrows=[]
for blk in ['sleeper','service','capacity','stopgap']:
    for k,v in D[blk]['src'].items(): srcrows.append([blk+'.'+k,v[0],v[1]])
for blk in ['compatSrc','programsSrc','ordersSrc','corridorEquipSrc']:
    for k,v in D[blk].items(): srcrows.append([blk+'.'+k,v[0],v[1]])
sheet('Commercial sources',['Item','Source','Note'],srcrows,[26,20,120])
def flat(prefix,o,out):
    for k,v in o.items():
        if isinstance(v,dict): flat(prefix+k+'.',v,out)
        else: out.append([prefix+k, json.dumps(v)])
rows=[]; flat('',D['params'],rows)
sheet('Assumptions',['Parameter (js/data/params.js)','Value'],rows,[44,40])
sheet('Sources',['Key','Title','URL','Opened'],[[k,v['title'],v['url'],v['accessed']] for k,v in S.items()],[22,80,90,12])
wb.save(os.path.join(HERE,'..','docs','right-of-way-data-workbook.xlsx'))
print('ok')
