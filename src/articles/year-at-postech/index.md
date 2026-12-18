---
title: A Year of Research at POSTECH
description: How I arranged an eleven-month visit to a computational imaging lab in South Korea, built an event ellipsometer, and lived in Pohang as a visiting PhD student.
originalDate: "2025-07-29"
englishDate: "2026-12-18"
originalUrl: https://note.com/elerac/n/nbef465b7251c
koreanUrl: https://postech.ac.kr/kor/newscenter/university-blog.do?mode=view&articleNo=35775
cover: ./cover.jpg
kind: essay
gallery:
  - src: ./gallery/shadows.jpg
    alt: Students crossing a sunlit floor patterned by the window frames
  - src: ./gallery/spring.jpg
    alt: Fresh green leaves on a hillside path
  - src: ./gallery/bench.jpg
    alt: An empty bench beside a shaded path
  - src: ./gallery/avenue.jpg
    alt: A tree-lined road through campus
  - src: ./gallery/courtyard.jpg
    alt: Looking through the courtyard toward a sunlit walkway
  - src: ./gallery/cat.jpg
    alt: A cat peering out from a gap in the wall
  - src: ./gallery/skylight.jpg
    alt: Light and shadow beneath a glass roof
  - src: ./gallery/ceiling.jpg
    alt: A view straight up through the square atrium
  - src: ./gallery/facade.jpg
    alt: An angular shadow across the façade
  - src: ./gallery/skylight-fish.jpg
    alt: Fish suspended beneath a circular skylight
  - src: ./gallery/reading.jpg
    alt: Silhouettes of students studying by the library windows
  - src: ./gallery/books.jpg
    alt: Rows of well-used books on a wooden shelf
  - src: ./gallery/window.jpg
    alt: A quiet afternoon at the window overlooking the trees
  - src: ./gallery/balconies.jpg
    alt: Looking down through the curved floors of the library
  - src: ./gallery/stacks.jpg
    alt: The library atrium seen from the ground floor
  - src: ./gallery/night.jpg
    alt: The central plaza lit up after sunset
---

“Can you come next month?”

It was January 2024. I’d just emailed Prof. Seung-Hwan Baek to ask if I could spend some time in his lab at Pohang University of Science and Technology (POSTECH) in South Korea. He replied almost immediately, and by the end of the week we were already on a video call. I hadn’t counted on things moving quite that fast. For one thing, I still needed a visa.

I made it there in March. I took a year’s leave from the University of Hyogo in Japan, where I was entering the third year of my PhD, and spent eleven months in Pohang, until February 2025.

## How I got in touch

I’d been following Prof. Baek’s work on polarization and multispectral imaging since around 2019, when he was a PhD student at KAIST. Neither my advisor nor I had met him. Then, in October 2023, I went to Pacific Graphics and found out that he was giving a tutorial.

I asked a few questions during the tutorial, enough for him to remember my face. Afterward, he told me to get in touch anytime. A few months later, I took him up on it.

I wanted to start a new project in Korea and see it through to a paper submission. I figured that would take at least six months, probably closer to a year. Taking leave meant putting off graduation by a year. Looking back, I’m glad I went when I did. By my third year I had enough experience for people to trust me to work fairly independently, and I got to join several projects alongside my own.

### A CVPR template before I even arrived

For the month before I left Japan, we met online once a week. Prof. Baek asked me to come up with a research topic. I managed to put an idea together, and as soon as I pitched it, he opened Overleaf and set up a CVPR paper template on the spot.

That idea eventually became our CVPR 2025 paper.

## The lab in Pohang

Pohang is a port city on Korea’s east coast, about two hours by direct bus from Gimhae International Airport near Busan. The steel company POSCO has its headquarters there and helped establish POSTECH. The university has a compact campus built into the hills, with modern buildings tucked among the trees.

![The central plaza at POSTECH](./cover.jpg)
![A fountain framed by trees under a blue sky](./fountain.jpg)
![A tree-lined path between campus buildings](./campus.jpg)
![Afternoon light falling across the atrium](./atrium.jpg)
![Looking across the open floors of the campus library](./library.jpg)
![Strings of lights over the steps on campus after dark](./evening.jpg)

When I arrived, the Computer Graphics Lab had three faculty members, each leading a separate group. There were about forty students, all Korean, and more than half were PhD students. We mostly worked within our own groups but got together for activities like paper seminars.

I joined Prof. Baek’s Computational Imaging Group. It was only in its third year and already had six students in the combined master’s and PhD program and four master’s students. We each had a desk in a big shared office. For experiments, we had a darkroom with several large optical tables.

![Rows of workstations in our shared office](./office.jpg)
![My desk, with a photograph of the POSTECH mascot on both monitors](./desk.jpg)

Every week I had half an hour to an hour alone with Prof. Baek to talk through my research. Even on busy weeks, he’d drop by the office two or three times to see how we were doing and brainstorm with us.

On weekdays I’d get to the lab around 10:30 in the morning and head back to the dorm around 10 at night. On weekends I slept in a little and usually came in after lunch. Occasionally I’d work in my room or at the library. Going to the lab almost every day was easier than it sounds. Even late at night or on a weekend, there was usually someone else there. It helped to know I wasn’t the only one still at it.

## What we worked on

I started out on a project that we soon had to shelve because of limitations in our equipment. So I turned to the idea we’d discussed while I was still in Japan.

### Measuring polarization with an event camera

For [Event Ellipsometer](/projects/eventellipsometer/), we paired an event camera with rapidly rotating wave plates to make high-speed measurements of how objects change the polarization of light. The basic idea held up all the way through to publication. Our schedule was another matter.

Prof. Baek had suggested we wrap this one up by summer and move on to the next project. It took everything I had to meet the November deadline for CVPR. The paper was accepted as a Highlight at CVPR 2025.

### Getting a projector and camera in sync

Another team in the lab was using a diffraction grating and a projector to capture depth and hyperspectral images of moving scenes at the same time. They were having trouble synchronizing the projector and camera. I helped build a system that could keep them in sync at 60 frames per second. [That paper](https://shshin1210.github.io/DDSL/) was also accepted at CVPR 2025.

### Measuring real materials

We also built a [dataset of material reflectance](https://yunseong0518.github.io/projects/hpBRDF/) that recorded polarization across wavelengths from the visible to the near infrared. We’d hoped to submit to SIGGRAPH at the end of January, but we didn’t have enough results by then. I continued helping with the experiments and writing remotely after I returned to Japan. We submitted in May and the paper was accepted at SIGGRAPH Asia 2025.

There were a few other projects, too. One submission to CVPR was rejected. As of November 2025, another paper was under review, and I was still working with a student who’d joined the group in mid-February, just before I left, to pursue an idea I’d had.

The deadlines overlapped, and I was still in the darkroom running experiments right up until I went home. What really wore me out was trying to catch up on work in Japan on weekends. I had a journal revision, a symposium talk to prepare, a book to work on, and younger students who wanted to talk about their research.

## Life outside the darkroom

### Lunch and dinner

Our lab went out for lunch and dinner together at set times every day. I soon fell into the habit, too. Sometimes we ate on campus. Other times someone with a car would give us a lift to a restaurant.

At the main cafeteria, a balanced set meal cost around 3,500 won. Most other meals on campus ran from 4,000 to 8,000 won. There were cafés, a sandwich shop, a Burger King, and even a pub. The campus app let me check the day’s menu and order coffee.

![A selection of meals I ate on campus](./meals.jpg)

The shopping district was a fifteen- to twenty-minute walk away. We’d go out for kimchi stew, grilled pork belly, cold noodles, or beef short rib soup. When I felt like Japanese food, I could get tonkatsu, ramen, or sushi. A meal off campus usually cost 10,000 to 15,000 won.

Pohang also has its own seafood specialties, including *gwamegi*, dried herring or Pacific saury, and *mulhoe*, a cold soup with raw fish.

### How far I got with Korean

My labmates spoke Korean among themselves and switched to English whenever they talked to me. That worked well for everything from everyday conversation to research discussions.

In town, people would take one look at me and start speaking Korean. I blended in perfectly until it was my turn to say something.

For my first three months I took a Korean class for international students. I learned to read Hangul and picked up some basic vocabulary and grammar. When two native speakers talked to each other, though, I could catch a word here and there and still have no idea what they were talking about. I’d have liked to study more, but I had trouble finding the time alongside research.

![My Korean textbook and a dried persimmon from my teacher](./class.jpg)

I met exactly one other Japanese person in Pohang, a master’s student visiting POSTECH for a month that summer. I did meet Korean students who’d studied Japanese in high school, and some had kept it up for fun. Several labmates took trips to Japan while I was there.

### Sharing a room at DICE

I lived in DICE, the Dormitory for International Cultural Exchange, about a minute’s walk from the building with the cafeteria and convenience store. Most residents were undergraduate exchange students, with a few graduate students like me. Rent was 36,250 won a week, including water and electricity, paid in advance for a block of weeks after I arrived.

![The red brick exterior of DICE](./dice.jpg)
![Our room with the mattresses still propped against the walls](./dorm.jpg)
![Storage drawers under one of the beds](./room-storage.jpg)
![The desks by our window](./room-desk.jpg)

Two people shared a fairly small room. My roommates changed a few times over the year. Between late-night gaming and snoring, I had my share of rough nights, but I survived.

We had desks, storage under the beds, air conditioning, heated floors, and Wi-Fi on the university network, so I could read journal papers from my room. I could also rent bedding by requesting it in advance. There were shared tables, kitchens, and refrigerators, and each floor had showers and laundry facilities. A load of laundry cost 500 won to wash and another 500 to dry. I paid with a prepaid card and brought my own detergent.

### A few practical details

I went on a D-2 visa. I opened an account at the Woori Bank branch on campus and got a debit card. I hardly ever used cash.

I bought a Korean eSIM before leaving Japan. Once I had my foreign resident card, I switched to a prepaid SK Telecom SIM. My plan cost 166 won a day to keep the number, plus data. Having to go to a physical store to top it up was a nuisance.

## A few days I remember

In April I won third prize in the Life category of the university photo contest. I’d photographed PONIX, the POSTECH mascot, sitting down with a book in the middle of the library.

![PONIX reading a book beneath the curved balconies of the library](./contest.jpg)

In May the campus festival ended with fireworks. One student who’d skipped the festival to work in the darkroom heard the explosions outside and joked that he thought North Korea had invaded.

![The stage lit up in red at the campus festival](./festival.jpg)
![A guitarist playing under blue stage lights](./guitar.jpg)

In June I presented a poster on our work in progress at KCGS, a Korean computer graphics conference. In August I went straight from Pohang to MIRU in Kumamoto, Japan. I left my dorm in the morning and was at Kumamoto Castle Hall by evening. After the conference I spent a week with my family before heading back to Korea.

My family came to Korea in September, and I met them in Busan. In October there was a German event on campus. Free beer and sausages in the autumn breeze. Hard to beat.

It took me until February, just before I left, to go sightseeing around Yeongildae Beach in Pohang.

![The looping steel walkway of Space Walk in Pohang](./pohang.jpg)
![Looking out at Yeongildae Beach from a café](./cafe.jpg)

## Looking back

One conversation with my labmates has stayed with me. They told me that both master’s and PhD students in their lab were paid. I explained that in Japan, PhD students often have to compete for funding through programs like JSPS DC or JST SPRING.

“So how do Japanese PhD students live if they don’t get the funding?”

I’d like to know, too.

When computer science students in Japan talk about doing research abroad, the US and Europe tend to come up first. I’d put Korea on that list. From Japan it was a short flight with no time difference, and I settled into everyday life quickly. What I appreciated most was working alongside so many experienced PhD students. They led projects, mentored younger students, and made the lab a place where I could learn something just by being there.

When I was considering a visit abroad, I read a lot of accounts by people who’d gone before me. They helped me work out what a stay like this might actually involve. I hope mine does the same for someone else.

I’m grateful to Prof. Seung-Hwan Baek for welcoming me into his group and guiding my research, and to my advisor, Prof. Shinsaku Hiura, for supporting my decision to go. Thank you to my friends at POSTECH who helped me in and out of the lab, and to the university staff who made the visit possible.
