# Micro Topic Map

The plan for everything the game will cover, decided 8 December 2026. It replaces
the 75-chapter plan (30 questions each) with micro topics: short quizzes on one
specific thing. The same data is in `docs/micro-topic-map.json` for code to read.

## How it is structured

- **Topic** (Arrest and Court) > **Group** (Bond and Bail) > **Micro topic** (Who sets bond).
- Every micro topic has a bank of **8 questions**. A quiz deals **5** of them.
- Passing a micro topic: **4 of 5 right**, with **2 hearts** (the second miss ends the quiz).
- Money ladder per quiz: $100, $1,000, $10,000, $100,000, $1,000,000.
- A 1 to 10 confidence rating **before and after every micro topic**, with a **Skip** button.
  A skip is recorded as a skip, never as a rating.
- Questions follow the writing rules in `docs/CONTENT.md`.

## Order

- **Arrest and Court** and **Sentencing and Custody** follow the steps of a case. The next
  group opens after you pass one micro topic in the group before it.
- Groups marked *any time* inside those two topics are always open.
- The other 5 topics are open in any order.
- Inside every group, micro topics can be played in any order.

## Handle with care

These groups need extra care with wording and attorney review before launch. Groups
marked **quiet** also use quiet mode (no money, stars, streaks, chimes or share; a care
card and a Take a break button).

- Protection Orders (Crimes and Victims) **quiet**
- Domestic Violence (Crimes and Victims) **quiet**
- Stalking, Harassment (Crimes and Victims) **quiet**
- Wrongful Convictions (Second Chances)
- Immigration (Community and System)
- Disparities (Community and System)
- When CPS Gets Involved (Young People) **quiet**

Left out on purpose (decided November 2026): sex offender registry, sexual assault
survivors' rights, human trafficking. Resisting and obstructing stays a separate special
topic for CCJT's R&O study.

## Totals

| Topic | Order | Groups | Micro topics | Questions |
| --- | --- | --- | --- | --- |
| Stops and Searches | Any order | 12 | 45 | 360 |
| Arrest and Court | In case order | 12 | 47 | 376 |
| Sentencing and Custody | In case order | 10 | 34 | 272 |
| Crimes and Victims | Any order | 14 | 51 | 408 |
| Second Chances | Any order | 10 | 31 | 248 |
| Community and System | Any order | 10 | 31 | 248 |
| Young People | Any order | 7 | 25 | 200 |
| **Total** | | **75** | **264** | **2,112** |

Micro topics marked (have) can be built mostly from existing Courthouse and Juvenile
questions: 33 of 264. Old questions keep their IDs when they move (see CONTENT.md).

## Stops and Searches (45)

| Group | Micro topics | # |
| --- | --- | --- |
| Staying Silent | Saying it out loud (have) · What silence covers · Giving your name · When Miranda applies | 4 |
| Asking for a Lawyer | The exact words · What police must do next · A lawyer when you can't pay | 3 |
| Talking to Officers | Am I free to leave? (have) · What police can say (have) · Questions you don't have to answer · Staying calm and safe | 4 |
| Street Stops | Why police can stop you · Pat-downs · Walking away · Stops in a group | 4 |
| Traffic Stops | What the driver must show · Passengers · Getting out of the car · Tickets or arrest | 4 |
| Search and Consent | Saying no to a search · Who else can say yes · Changing your mind · Things in plain view | 4 |
| Searches at Home | Opening the door · Warrants at the door · Emergencies · Roommates and guests | 4 |
| Phone Searches | Phones need a warrant · Passcodes and face unlock · Your data held by companies | 3 |
| Warrants | Search warrants · Arrest warrants · Checking for a warrant · What a warrant must say | 4 |
| Filming Officers | Your right to record · Keeping your distance · When an officer says stop · Saving and sharing video | 4 |
| Protest Rights | Where you can protest · Orders to leave · Signs, masks and speech · Arrested at a protest | 4 |
| Force and Body Cams | When police can use force · Body cameras · Making a complaint | 3 |

## Arrest and Court (47)

| Group | Micro topics | # |
| --- | --- | --- |
| Arrest and Booking | What an arrest is · Booking: prints and photos · Your phone call and property · How long they can hold you | 4 |
| Bond and Bail | Who sets bond · Kinds of bond · Bond rules you must follow · Bail bondsmen (have) | 4 |
| Arraignment | What happens at arraignment · The pleas you can enter · Asking for a lawyer there | 3 |
| Public Defenders | Getting a free lawyer (have) · You and your lawyer (have) · What your lawyer keeps private | 3 |
| Types of Charges | Civil infractions · Misdemeanors · Felonies · Who decides the charge (have) | 4 |
| How a Case Moves | Misdemeanor or felony path · The preliminary exam · Motions before trial · Your right to a speedy trial | 4 |
| Plea Deals | What a plea deal is · Your choice to plead · What you give up · No contest pleas | 4 |
| Trials | The Judge (have) · Court staff (have) · Judge or jury trial · Your right not to testify · Watching court (have) | 5 |
| Missed Court | Missing a court date (have) · Bench warrants · Moving a court date the right way | 3 |
| Jury Duty (any time) | Who gets called (have) · Your summons (have) · Your job and pay (have) · Jury duty scams (have) · Picking the jury (have) · Reaching a verdict (have) | 6 |
| Witnesses, Victims (any time) | Being a witness · Subpoenas · Interpreters (have) | 3 |
| Forensics and Evidence (any time) | DNA · Fingerprints · Eyewitness memory · Keeping evidence safe | 4 |

## Sentencing and Custody (34)

| Group | Micro topics | # |
| --- | --- | --- |
| Sentencing | Who decides your sentence · Sentencing guidelines · The presentence report · Speaking at sentencing | 4 |
| Fines and Fees | Court costs · When you can't afford to pay · Payment plans and community service | 3 |
| Restitution | What restitution is · Who gets paid · When you can't pay it | 3 |
| Appeals | What an appeal is · Appeal deadlines · A lawyer for your appeal | 3 |
| Probation | Probation officers (have) · Probation rules · Ending probation early | 3 |
| Probation Violations | Technical or new crime · Violation hearings · Limits on jail for small violations | 3 |
| Parole | The parole board · Parole rules · Parole or probation | 3 |
| Life in Custody | Jail or prison · Medical care inside · Filing a grievance · Religion and mail rules | 4 |
| Loved One Inside | Phone calls and costs · Visits · Sending money and mail · Finding someone in jail | 4 |
| Getting Out | Release day · Getting your ID back · Refunds on phone and commissary money · Help after release | 4 |

## Crimes and Victims (51)

| Group | Micro topics | # |
| --- | --- | --- |
| Traffic Tickets | What a civil infraction is · Points on your license · Fighting a ticket · Ignoring a ticket | 4 |
| City Ordinance Tickets | What an ordinance is · City rule or state law · Common city tickets | 3 |
| Driving Charges | Drunk driving · Driving high · Driving on a suspended license · Fleeing police · Leaving a crash | 5 |
| Theft and Property | Shoplifting levels · Store demand letters · Taking and keeping things · Damaging property | 4 |
| Public Order Charges | Trespassing · Disorderly conduct · Resisting and obstructing · Loitering | 4 |
| Assault, Self-Defense | Assault and battery · Self-defense · Defending someone else · Fights and threats | 4 |
| Drugs and Marijuana | Marijuana at 21 · Where you can't use it · Drug possession · Selling and sharing | 4 |
| Gun Laws | Carrying a gun · Safe storage · Red flag orders · Who can't have a gun | 4 |
| Victim Rights | Your rights as a victim · Speaking at sentencing · Victim compensation · Being told when someone is released | 4 |
| Protection Orders (quiet) | The three kinds of PPO · Getting a PPO · When a PPO is broken | 3 |
| Domestic Violence (quiet) | What counts as domestic violence · Getting help and staying safe · Guns and domestic violence | 3 |
| Stalking, Harassment (quiet) | What stalking is · Online harassment · Reporting it | 3 |
| Scams, Identity Theft | Common scams · Fake police and warrant calls · Identity theft steps | 3 |
| Hate Crimes | What makes it a hate crime · Michigan's ethnic intimidation law · Reporting bias | 3 |

## Second Chances (31)

| Group | Micro topics | # |
| --- | --- | --- |
| Diversion | What diversion is · Who can get it · Finishing the program | 3 |
| Treatment Courts | Drug court · Mental health court · Veterans court | 3 |
| Youthful Trainee | Who qualifies (ages 18 to 26) · What it does for your record · How you can lose it | 3 |
| Expungement | Automatic expungement (Clean Slate) · Applying to expunge · Who can still see it · Old marijuana convictions | 4 |
| Life With a Record | Background checks · Talking about your record · Job applications | 3 |
| Housing and Jobs | Renting with a record · Work licenses · Getting turned down | 3 |
| License Suspension | Why licenses get suspended now · Getting your license back · Child support and your license | 3 |
| Restoring Rights | Guns after a felony · Jury service after a felony · Running for office | 3 |
| Voting With a Record | Who can vote · Voting from jail · Registering after release | 3 |
| Wrongful Convictions (care) | How it happens · Getting a case looked at again · Money for the wrongly convicted | 3 |

## Community and System (31)

| Group | Micro topics | # |
| --- | --- | --- |
| Mental Health, 988 | What 988 is · 988 or 911 · Mental health and police | 3 |
| Overdose Amnesty | Calling 911 for an overdose · Naloxone · What the law doesn't cover | 3 |
| Homelessness Rules | Sleeping in public · Asking for money · Your belongings · Using public spaces | 4 |
| Immigration (care) | Your rights with ICE · Local police and ICE · Criminal cases and immigration | 3 |
| Who Makes the Laws | City, county, state, federal · How a law gets made · Who to contact | 3 |
| Federal vs. State | Two court systems · Federal crimes · Federal agents | 3 |
| Public Records | FOIA basics · Court records (have) · Police records | 3 |
| Disparities (care) | Who gets stopped · Who is in jail · What the data shows | 3 |
| Oversight | Police complaints · Civilian oversight boards · Internal affairs | 3 |
| Surveillance | Cameras and plate readers · Facial recognition · Your phone's location data | 3 |

## Young People (25)

| Group | Micro topics | # |
| --- | --- | --- |
| Juvenile Court | How juvenile court works · Questioning at your age · Parents and police (have) · Held after a pickup (have) · Truancy and running away (have) | 5 |
| Charged as an Adult | Adult court at 14 and up (have) · What changed for 17-year-olds | 2 |
| School Rights | When staff can search (have) · Phones, lockers and dogs (have) · Saying yes to a search (have) · When police get involved (have) · Free speech at school (have) · Getting suspended (have) · Appeals and your file (have) · OK2SAY tip line (have) | 8 |
| Juvenile Records | Who can see them · Clearing them | 2 |
| Minor in Possession | Drinking, vaping and 18 (have) · MIP tickets · Calling for help when someone is drunk | 3 |
| Online Threats | Threats and jokes · Posting about school | 2 |
| When CPS Gets Involved (quiet) | What CPS does · When CPS calls · Foster care basics | 3 |
