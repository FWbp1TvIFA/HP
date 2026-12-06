/* Grow: short, kind lessons about everyday life, each with one tiny thing to try today, and a private list of the things
   you want to get better at. Asked for on 6 Dec 2026: "I dont know how to do many things, can you please teach me?",
   "Add it to app", "About general life, things i need to improve". Free and built in: no AI service, nothing paid.
   Data:
   - Trying a lesson is a happy moment in "cheers" {to: 0, item: "grow:<lesson id>", row: "grow", title, art, pts}. Its points
     count towards the person's level on the Happy page, and to: 0 keeps it off everyone's "Making X happy" page.
   - Goals are private: "myGrow" lives under users/{uid}/grow, which only the signed-in account can read.
     {kind: "goal", who, title, emo, note, days: [YYYY-MM-DD], done, doneAt} and {kind: "prefs", who, focus: [topic keys]}.
     Working on a goal gives points through a cheer that names no goal ("Worked on a goal"), so the goal stays private.
   Lesson ids are the topic key and the lesson's place in it (love1, love2...): add new lessons at the end of a topic and
   never reorder, or old ticks move to other lessons. Runs inside the app: uses its helpers through window.HHK. */
(function () {
  "use strict";
  const K = window.HHK; if (!K) return;
  const { S, ST, peopleRaw, pname, esc, openSheet, closeSheet, sheetHead, toast, render, viewId, iso, addDays, TODAY, ago, kidId, baseRaw, tabBack, switched } = K;

  /* ---------- the lessons ----------
     each lesson: [emoji, title, [what to know, in short sentences], the one thing to try today, optional page to open]
     {p} becomes the partner's name (or "your partner"), {k} the child's name (or "your child"). */
  const TOPICS = [
    { k: "love", name: "Being a great partner", emo: "💞", g: ["#FFB3CF", "#FF5E8E"], L: [
      ["🙏", "Say thank you for small things", ["People feel loved when they feel noticed.", "A thank-you for something small, like a cup of tea or a clean kitchen, means more than you think.", "Be exact: \"Thanks for cooking, the soup was lovely\" beats a quick \"thanks\"."], "Thank {p} for one exact thing today."],
      ["👂", "Ask: help, or just listen?", ["When someone shares a problem, we often jump in to fix it.", "Sometimes they only want to be heard.", "Ask first: \"Do you want ideas, or do you want me to just listen?\""], "Next time {p} tells you about a problem, ask that question before giving advice."],
      ["📵", "Ten minutes, no phones", ["Ten minutes of full attention beats an hour of half listening.", "Put your phone face down, or in another room.", "Ask about the best part and the hardest part of their day."], "Have a 10-minute phone-free chat with {p} tonight."],
      ["💬", "Say sorry the right way", ["A good sorry has three parts: what you did, that you see how it felt, and what you will do next time.", "\"I'm sorry I snapped at you. That wasn't fair. Next time I'll take a break first.\"", "Leave out \"but\". A sorry with a \"but\" sounds like an excuse."], "Think of one small thing and say a proper sorry for it."],
      ["🧺", "Notice the hidden jobs", ["A home is full of jobs nobody sees: remembering appointments, planning meals, buying presents.", "Pick up one of them without being asked.", "Doing it without being asked is the part that shows love."], "Do one home job {p} usually does, without being asked."],
      ["🌹", "Small surprises", ["Little surprises often mean more than big presents.", "A drink made just how they like it, a note in a bag, their favourite snack.", "The Happy page keeps a list of what {p} loves. Use it for ideas."], "Do one small surprise for {p} today.", "happy"],
      ["🗓️", "Plan time for two", ["Couples who keep spending time together stay closer.", "It doesn't need money: a walk, a picnic, a movie at home after bedtime.", "Put it in the calendar so it really happens."], "Put a date with {p} in the Calendar.", "calendar"],
      ["✋", "Five kind words for every complaint", ["Happy couples have many more kind moments than unkind ones. Researchers found about five good ones for every bad one.", "Kind words can be tiny: \"You look nice\", \"Good idea\", \"I'm glad you're here\".", "Then, when a complaint does come, it lands softer."], "Say five kind things to {p} today before any complaint."],
    ] },
    { k: "parent", name: "Being a great parent", emo: "🧸", g: ["#FFD7B0", "#FF9A2E"], L: [
      ["🧸", "Ten minutes of special time", ["Give {k} ten minutes a day where they choose the game and you just join in.", "No phone, no teaching, no correcting. Just play and enjoy it.", "Kids who get this time often behave better the rest of the day."], "Give {k} 10 minutes of special time today."],
      ["🌟", "Praise the effort", ["\"You're so smart\" is nice, but \"You worked really hard on that\" helps more.", "Praising effort teaches kids that trying is what makes them better.", "Be exact: \"You kept going even when the song was hard.\""], "Praise {k}'s effort, not the result, three times today."],
      ["🙂", "Name the feeling", ["When kids are upset, naming the feeling helps them calm down.", "\"You look really frustrated that the tower fell.\"", "You don't have to agree or fix it. Just show you understand."], "Next time {k} is upset, name the feeling before anything else."],
      ["👇", "Get down to their level", ["Kneel or sit so your eyes are level with {k}'s.", "Speak softly. A quiet voice is often heard better than a loud one.", "A gentle touch on the shoulder first gets their attention."], "Give one instruction today at {k}'s eye level, in a calm voice."],
      ["✅", "Say what to do", ["\"Don't run!\" says what not to do. \"Walk, please\" says what to do.", "Short, clear, kind words work best.", "Give a choice when you can: \"Bath first or teeth first?\""], "Turn three \"don'ts\" into \"dos\" today."],
      ["📖", "Read together", ["Reading together every day helps words, learning and closeness.", "Let {k} pick the book, do funny voices, and ask \"What happens next?\"", "Ten minutes at bedtime is plenty."], "Read with {k} for 10 minutes today."],
      ["🥚", "Give them a real job", ["Kids love to feel useful.", "Cracking eggs, setting the table, watering plants, pairing socks.", "It takes longer at first. That's OK, they're learning."], "Give {k} one real job at home today, and thank them."],
      ["🩹", "Fix it after you shout", ["Every parent loses their temper sometimes.", "What matters is coming back: \"I'm sorry I shouted. I was tired. It's not your fault.\"", "This teaches {k} how to fix mistakes too."], "Next time you get cross, go back within an hour and say sorry to {k}."],
    ] },
    { k: "calm", name: "Calm and patience", emo: "🧘", g: ["#C9F1F3", "#2CCFD6"], L: [
      ["🌬️", "Box breathing", ["Breathe in for 4, hold for 4, breathe out for 4, hold for 4.", "Slow breathing tells your body it is safe, so stress and anger go down.", "Do it four times. It takes about one minute."], "Do four rounds of box breathing right now."],
      ["⏸️", "Pause before you speak", ["Strong feelings rise fast, and they fade if you don't feed them.", "When you feel hot, wait. Count to ten slowly.", "It's OK to say: \"I need five minutes. I'll come back.\" Then come back."], "Once today, count to ten slowly before you answer when you feel annoyed."],
      ["🍔", "Hungry, angry, lonely, tired?", ["We get short-tempered much faster when we are Hungry, Angry, Lonely or Tired. Some people call it HALT.", "Before a hard talk, check yourself.", "Eat, rest or take a break first. Then talk."], "Notice once today if you are hungry or tired before you get cross."],
      ["🔉", "Lower your voice", ["When someone gets loud, we naturally get louder too.", "Try the opposite: speak slower and softer.", "Calm is catching. Others often calm down with you."], "In one tense moment today, make your voice softer instead of louder."],
      ["🗓️", "Will it matter in a week?", ["Many things that annoy us are small: a mess, a wait, a mistake.", "Ask yourself: will this matter in a week? In a year?", "If not, let it go and save your energy for what matters."], "Let one small annoyance go today."],
      ["🎒", "Calm mornings start the night before", ["Rushed mornings make everyone grumpy.", "Pack bags, lay out clothes and find keys the night before.", "Ten minutes at night can save a stressful morning."], "Get tomorrow ready tonight: bags, clothes, keys."],
      ["🔎", "Know what sets you off", ["Most of us get upset by the same few things again and again.", "Being late? Mess? Noise? Feeling ignored?", "Knowing yours means you can plan for it."], "Think of what upset you most this week, and what you could do differently next time."],
      ["🐢", "Slow down one thing", ["Rushing makes us tense.", "Choose one thing to do slowly today: eating, walking, a shower.", "Notice the taste, the air, the warm water. This is called mindfulness."], "Do one everyday thing slowly today, and notice it."],
    ] },
    { k: "talk", name: "Talking and listening", emo: "🗣️", g: ["#BFE0FF", "#56A8FF"], L: [
      ["🔁", "Say back what you heard", ["Good listeners check they understood.", "\"So work was really stressful because of the new boss?\"", "People feel truly heard, and mix-ups get fixed early."], "In one chat today, say back what you heard before you answer."],
      ["❓", "Ask open questions", ["\"How was your day?\" usually gets \"Fine\".", "Try \"What was the best part of your day?\" or \"What made you laugh today?\"", "Open questions start real conversations."], "Ask someone in the family an open question at dinner."],
      ["🤐", "Don't interrupt", ["Wait until the other person has really finished.", "Count two seconds in your head after they stop.", "Often they say the most important part last."], "Count two seconds before you reply, all day today."],
      ["🫶", "Use \"I\" words", ["\"You never help!\" starts a fight.", "\"I'm tired and I'd love some help with the dishes\" starts a solution.", "Say how you feel and what you need."], "Turn one \"you always\" into \"I feel… I need…\" today."],
      ["🎯", "The problem, not the person", ["\"The bins weren't taken out\" is about a problem.", "\"You're lazy\" is about a person, and it hurts.", "A problem can be fixed together. Name-calling can't."], "If something goes wrong today, talk about the problem, not the person."],
      ["⏰", "Pick a good time", ["Big talks go badly when someone is hungry, tired or rushing.", "Ask: \"Is now a good time to talk about something?\"", "If not, agree on a time that is."], "Before your next serious talk, ask if it's a good time."],
      ["🙅", "Say no kindly", ["You can't say yes to everything.", "A kind no: \"Thanks for asking. I can't this time.\"", "You don't need a long excuse."], "Practise one kind, short no this week."],
      ["👀", "Listen with your body", ["Turn to face the person.", "Put the phone down and look at them.", "Nod, and say small things like \"Mm\" or \"Really?\""], "Next time someone talks to you, put everything down and turn to them."],
    ] },
    { k: "money", name: "Money basics", emo: "💰", g: ["#FFE7A3", "#FFCB2E"], L: [
      ["🧾", "Know where it goes", ["You can't fix what you can't see.", "For one week, write down everything you spend, even a coffee.", "Most people are surprised where their money goes."], "Add today's spending in Money.", "money"],
      ["🥧", "A simple budget", ["One easy start is 50/30/20: about half for needs (rent, food, bills), about a third for wants, and a fifth for savings or paying off debt.", "It's a guide, not a rule. Change it to fit your family.", "The point is to decide before you spend."], "Look at last month in Money and see roughly how it splits.", "money"],
      ["🛟", "A rainy-day fund", ["Life brings surprises: a car repair, a broken fridge.", "Start with a goal of $1,000 in a separate savings account.", "Then build up towards three months of living costs."], "Set up an automatic transfer into savings, even $20 a week."],
      ["💳", "Pay the card in full", ["Credit card interest is often around 20% a year.", "Pay the whole balance each month if you can.", "Be careful with buy now, pay later: many small payments add up fast."], "Check what you owe on cards and buy now, pay later."],
      ["⏳", "Wait 24 hours", ["Shops are designed to make us buy on the spot.", "For anything you want (not need) over $100, wait one day.", "If you still want it tomorrow, it's probably a good buy."], "Put one thing you want on a wait list today instead of buying it."],
      ["🔌", "Check one bill a year", ["Power, phone, internet and insurance prices creep up.", "Once a year, compare deals and call to ask for a better price.", "One phone call can save hundreds of dollars."], "Pick one bill and check if there's a cheaper deal.", "bills"],
      ["🛡️", "Spot scams", ["Never share a code sent to your phone, even with someone who says they are from your bank.", "Banks and the government will not ask for your password.", "If unsure, hang up and call back on the number from their official website."], "Tell the family: never share a phone code with anyone."],
      ["🧑‍🏫", "Free money help", ["Moneysmart (moneysmart.gov.au) is the Australian government's free money website, with budget planners and calculators.", "If debts feel too big, the National Debt Helpline (1800 007 007) gives free, private advice.", "Asking early is smart, not shameful."], "Open moneysmart.gov.au and try its budget planner."],
      ["🦘", "Check your super", ["Super is your money for later in life.", "Having several super accounts can mean paying fees several times.", "Look up your balance and fees in your fund's app or through myGov."], "Look up your super balance, and how many accounts you have."],
    ] },
    { k: "health", name: "Body and health", emo: "💪", g: ["#B6F2C9", "#3DD68C"], L: [
      ["🚶", "Move every day", ["Australia's guidelines say adults should be active for 2½ to 5 hours a week. That's about 30 minutes most days.", "A brisk walk counts.", "Short bits add up: three 10-minute walks are fine."], "Go for a 10-minute walk today, maybe after dinner."],
      ["💧", "Water first", ["Start the day with a glass of water.", "Keep a bottle with you.", "Choose water over soft drink and juice most of the time."], "Drink a glass of water as soon as you wake up tomorrow."],
      ["😴", "Sleep 7 to 9 hours", ["Most adults need 7 to 9 hours of sleep.", "Good sleep helps mood, patience, memory and weight.", "Going to bed at the same time each night helps most."], "Set a bedtime alarm for tonight.", "alarms"],
      ["📱", "Screens off before bed", ["Phones keep our brains busy.", "Put the phone away 30 minutes before sleep.", "Charge it outside the bedroom if you can."], "Put your phone away 30 minutes before bed tonight."],
      ["🥦", "Half a plate of veg", ["Fill half your plate with vegetables or salad.", "A quarter for protein (meat, fish, eggs, beans, tofu) and a quarter for grains (rice, pasta, bread).", "Frozen vegetables are cheap and just as good."], "Add one extra vegetable to dinner today."],
      ["🧍", "Sit less", ["Sitting for hours is hard on the body.", "Stand up and stretch every hour.", "Take phone calls standing or walking."], "Stand up and stretch once an hour today."],
      ["☀️", "Morning light", ["Getting outside in the morning helps you feel awake.", "It can help you sleep better at night too.", "In the middle of the day, remember sun safety: slip, slop, slap, seek, slide."], "Spend 10 minutes outside this morning."],
      ["🩺", "A yearly check-up", ["Many problems are easier to fix when found early.", "See your GP for a check-up once a year, even when you feel fine.", "Ask about blood pressure, blood tests and a skin check."], "Book a check-up, or put a reminder in the Calendar.", "calendar"],
    ] },
    { k: "mind", name: "Mind and mood", emo: "🌈", g: ["#CDB6FF", "#A47BFF"], L: [
      ["🌟", "Three good things", ["Before bed, think of three good things from today.", "They can be tiny: a nice coffee, a laugh, a sunny walk.", "Doing this often can lift your mood over time."], "Tonight, say or write three good things from today."],
      ["💭", "Thoughts are not facts", ["When something goes wrong, our mind may say \"I'm useless\".", "That's a thought, not a fact.", "Try a fairer one: \"I made a mistake. I can fix it.\""], "Catch one harsh thought today and swap it for a fairer one."],
      ["🤗", "Talk to yourself like a friend", ["We are often harder on ourselves than on anyone else.", "Ask: what would I say to a good friend in my place?", "Then say that to yourself."], "Say one kind thing to yourself today."],
      ["☎️", "Call a friend", ["Friends keep us healthy and happy.", "Busy parents often lose touch with friends.", "A five-minute call or a message is enough to stay close."], "Message or call one friend you haven't spoken to for a while."],
      ["🎯", "One thing at a time", ["Doing many things at once makes us slower and more stressed.", "Pick one thing. Finish it. Then the next.", "Turn off notifications while you focus."], "Do one job today with your phone in another room."],
      ["🌳", "Get outside", ["Time in parks, gardens or by the water lowers stress.", "Even 20 minutes helps.", "Take the family: it's free and everyone feels better."], "Spend 20 minutes outside in nature this week."],
      ["🙌", "Asking for help is strong", ["Everyone struggles sometimes.", "Your GP is a good first step. They can help with stress, sleep and low mood.", "Lifeline (13 11 14) answers any time, day or night. Beyond Blue (1300 22 4636) can help too."], "Save Lifeline's number, 13 11 14, in your phone."],
      ["🎨", "Do something just for fun", ["Fun is not a waste of time. It recharges you.", "Music, a hobby, a game, the piano.", "Even 15 minutes counts."], "Do 15 minutes of something just for fun today.", "piano"],
    ] },
    { k: "home", name: "Home and tidy", emo: "🧹", g: ["#C4F5EA", "#21C7A8"], L: [
      ["⏱️", "The two-minute rule", ["If a job takes less than two minutes, do it now.", "Hang up the towel, rinse the cup, put the shoes away.", "Small jobs left undone turn into a big mess."], "Use the two-minute rule all day today."],
      ["🔟", "Ten-minute reset", ["Every evening, the whole family tidies for ten minutes.", "Put on a song or set a timer. Make it a game.", "Mornings start much calmer."], "Do a 10-minute family tidy tonight."],
      ["🔑", "A home for everything", ["Things get lost when they have no home.", "Keys on a hook, bags on a peg, papers in one tray.", "Make sure everyone knows the spots."], "Choose one home for the thing that gets lost most."],
      ["↔️", "One in, one out", ["When something new comes in, something old goes out.", "Give it away, sell it or recycle it.", "It stops clutter piling up."], "Find one thing to give away today."],
      ["📆", "The Sunday plan", ["Ten minutes on Sunday saves hours in the week.", "Look at the calendar, plan dinners and write the shopping list.", "Do it together so everyone knows the plan."], "Plan this week's dinners.", "meals"],
      ["📋", "Share the jobs", ["A home works best when everyone helps.", "Write down the jobs and share them fairly. Kids can do small ones.", "Say thank you when a job is done."], "Add one shared home job to Lists.", "lists"],
      ["🍽️", "Clean as you cook", ["Wash up or put things away while the food cooks.", "Fill the sink with hot soapy water before you start.", "After dinner there's much less to do."], "Clean as you go next time you cook."],
      ["🛏️", "Make your bed", ["It takes one minute.", "It's an easy first win of the day.", "A tidy bed makes the whole room look better."], "Make your bed tomorrow morning."],
    ] },
    { k: "food", name: "Cooking and food", emo: "🍳", g: ["#FFE2B8", "#FF7A45"], L: [
      ["🍝", "Master three dinners", ["You don't need to know a hundred recipes.", "Learn three easy dinners really well, like a stir-fry, a pasta and a soup.", "Then you can always make something good."], "Pick your three dinners, and cook one this week."],
      ["📝", "Shop with a list", ["Shopping without a list means buying more and forgetting things.", "Check the fridge first, then write the list.", "Stick to it in the shop."], "Add what you need to the shopping list before your next shop.", "lists"],
      ["🥡", "Cook once, eat twice", ["Make a double batch of soup, curry or pasta sauce.", "Freeze half in labelled boxes.", "On a busy night, dinner is already made."], "Double your next dinner and freeze half."],
      ["🧼", "Food safety basics", ["Wash your hands before cooking and after touching raw meat.", "Keep raw meat away from food that's ready to eat.", "Keep the fridge at 5°C or colder, and put leftovers in once they stop steaming."], "Check your fridge is cold enough, and clear out old leftovers."],
      ["🧑‍🍳", "Cook with {k}", ["Kids who help cook are often keener to try new food.", "Washing, stirring, tearing lettuce and cracking eggs are good jobs.", "It's messy, and it's fun."], "Let {k} help with one part of dinner."],
      ["🍳", "Eggs three ways", ["Eggs are cheap, quick and good for you.", "Learn to scramble, boil and fry them.", "Boiled: about 6 minutes for soft, 10 for hard."], "Cook eggs a way you haven't tried before."],
      ["🍎", "Healthy snacks ready", ["We grab what's easy when we're hungry.", "Keep fruit on the bench and cut veg in the fridge.", "Put treats out of sight."], "Put a fruit bowl where everyone can see it."],
      ["🍲", "Eat together", ["Family meals are a great time to talk.", "Phones away, TV off.", "Even a few nights a week makes a difference."], "Have dinner together tonight with no screens."],
    ] },
    { k: "habits", name: "Learning and habits", emo: "🚀", g: ["#D9C9FF", "#7C7FE0"], L: [
      ["🐣", "Make it tiny", ["Big goals are hard to start. Tiny ones are easy.", "Want to exercise? Start with one push-up. Want to read? One page.", "Once a tiny habit sticks, it grows by itself."], "Pick one tiny habit and do it today."],
      ["🔗", "Stack your habits", ["Join a new habit to something you already do.", "\"After I pour my coffee, I'll plan my day.\" \"After I brush my teeth, I'll stretch.\"", "The old habit reminds you of the new one."], "Make one \"After I…, I will…\" sentence and try it."],
      ["⏲️", "Fifteen minutes a day", ["A little every day beats a lot once a week.", "Fifteen minutes a day is more than 90 hours a year.", "That's enough to learn a song, some of a language, or a new skill."], "Spend 15 minutes learning something new today."],
      ["🐸", "Hardest thing first", ["Do the job you're dreading first.", "The rest of the day feels lighter.", "Your energy is often highest in the morning."], "Do your hardest job first tomorrow."],
      ["🗒️", "Top three for tomorrow", ["Before bed, write the three most important things for tomorrow.", "Your brain can rest, because it's written down.", "In the morning you know where to start."], "Write your top three for tomorrow tonight.", "lists"],
      ["🔥", "Don't break the chain", ["Mark every day you do your habit.", "Seeing a streak grow makes you want to keep going.", "Missed a day? Never miss two in a row."], "Try a lesson here every day this week and grow your streak."],
      ["🙋", "Ask for feedback", ["Ask someone you trust: \"What's one thing I could do better?\"", "Listen, say thanks, and don't argue.", "It's the fastest way to improve."], "Ask {p} or a workmate for one thing you could do better."],
      ["🔋", "Switch off after work", ["Rest is part of doing good work.", "Have a small ritual that ends the work day: a walk, a shower, changing clothes.", "Then be fully at home."], "Choose a \"work is over\" ritual and do it today."],
    ] },
    /* lessons for the child of the family: shorter words, bigger smiles */
    { k: "kind", kids: true, name: "Being kind", emo: "💛", g: ["#FFF0A8", "#FFCB2E"], L: [
      ["🙏", "Magic words", ["Please and thank you are magic words.", "They make people smile and want to help you."], "Say please and thank you every time today."],
      ["🧸", "Share and take turns", ["Sharing makes playing more fun.", "Take turns: you go, then I go."], "Share something with someone today."],
      ["🤝", "Be a helper", ["Helpers are heroes!", "Ask a grown-up: \"Can I help?\""], "Ask Mum or Dad \"Can I help?\" today."],
      ["💬", "Say sorry", ["Everyone makes mistakes.", "A good sorry: \"I'm sorry I pushed you. Are you OK?\""], "If you hurt someone today, say a kind sorry."],
      ["👋", "Ask someone to play", ["Being left out feels sad. Being asked feels great.", "If someone is alone, ask them to play."], "Ask someone new to play with you."],
      ["🤗", "Hugs and kind words", ["Tell your family you love them.", "A hug or a kind word can make a whole day better."], "Give someone in your family a big hug today."],
    ] },
    { k: "body", kids: true, name: "Looking after me", emo: "🦷", g: ["#BDEBFF", "#2CCFD6"], L: [
      ["🦷", "Brush for two minutes", ["Brush your teeth in the morning and at night.", "Two whole minutes: sing a song in your head!"], "Brush for two minutes, morning and night."],
      ["🧼", "Wash your hands", ["Germs are tiny and sneaky.", "Wash with soap for as long as it takes to sing Happy Birthday twice."], "Wash your hands before every meal today."],
      ["💧", "Drink water", ["Your body loves water.", "Have a drink when you're thirsty, and after playing."], "Drink a glass of water with every meal."],
      ["🌈", "Eat a rainbow", ["Red, orange, yellow, green, purple: each colour helps your body in a different way.", "Try a new colour on your plate."], "Eat three different coloured foods today."],
      ["🏃", "Play and move", ["Running, jumping and swimming make you strong.", "Play outside every day if you can."], "Play outside for 30 minutes today."],
      ["😴", "Sleep tight", ["Sleep helps you grow and learn.", "Same bedtime every night, and a story helps you drift off."], "Go to bed on time tonight with no fuss."],
    ] },
    { k: "feel", kids: true, name: "Big feelings", emo: "🌈", g: ["#FFC0DC", "#C78BFF"], L: [
      ["🐉", "Dragon breaths", ["When you feel cross, breathe in slowly through your nose.", "Then breathe out long and slow, like a dragon blowing fire."], "Do five dragon breaths."],
      ["🙂", "Name your feeling", ["Happy, sad, cross, scared, worried: all feelings are OK.", "Say it out loud: \"I feel sad.\" It helps!"], "Tell someone how you feel today."],
      ["🖐️", "Count to five", ["When you want to hit or yell, stop.", "Count your five fingers slowly. Then use your words."], "Practise counting to five slowly."],
      ["🫂", "Ask for a hug", ["When you feel sad or scared, ask for a hug.", "Grown-ups love to help."], "Ask for a hug when you need one."],
      ["🖍️", "Draw your feelings", ["Can't find the words? Draw it!", "What colour is your feeling today?"], "Draw a picture of how you feel."],
      ["😢", "It's OK to cry", ["Crying helps let sad feelings out.", "Everyone cries sometimes, even grown-ups."], "Tell someone what helps you feel better when you're sad."],
    ] },
    { k: "helper", kids: true, name: "Home helper", emo: "🧹", g: ["#B6F2C9", "#3DD68C"], L: [
      ["🧸", "Tidy your toys", ["When you finish playing, put your toys back in their home.", "Make it a race against a song!"], "Tidy your toys before dinner."],
      ["🍽️", "Set the table", ["Plates, cups, forks and spoons.", "You're a big help when you get dinner ready."], "Set the table for dinner tonight."],
      ["🛏️", "Make your bed", ["Pull up the covers and put your pillow on top.", "Easy, and done!"], "Make your bed in the morning."],
      ["🧺", "Clothes in the basket", ["Dirty clothes go in the washing basket, not on the floor.", "Then they come back clean!"], "Put all your clothes in the basket today."],
      ["🪴", "Water the plants", ["Plants get thirsty too.", "Give them a little drink and watch them grow."], "Help water the plants."],
      ["🥗", "Kitchen helper", ["Wash veggies, stir, tear lettuce.", "Always with a grown-up near the stove and knives."], "Help cook dinner."],
    ] },
    { k: "learner", kids: true, name: "Super learner", emo: "🚀", g: ["#BFE0FF", "#56A8FF"], L: [
      ["🎹", "A little every day", ["Practise a little every day: a new word, a song, a page.", "Little bits make you super good."], "Practise something for 10 minutes today.", "piano"],
      ["💪", "Not yet!", ["When something is hard, say \"I can't do it… yet!\"", "Your brain grows when you keep trying."], "Try again at something tricky."],
      ["📚", "Read a book", ["Books take you to new places.", "Read with a grown-up, or on your own."], "Read a book today."],
      ["❓", "Ask questions", ["Curious people learn the most.", "Ask \"Why?\" and \"How?\" lots!"], "Ask three questions today."],
      ["✏️", "Homework first", ["Do your homework first, then play.", "Then you can play with nothing to worry about."], "Finish your homework before play today."],
      ["🧑‍🏫", "Teach a grown-up", ["Teaching is the best way to learn.", "Teach Mum or Dad a new word or a song!"], "Teach a grown-up something you learned."],
      ["🐷", "Save, spend, share", ["Put pocket money in three jars: save, spend and share.", "Saving helps you buy something big later!"], "Make three money jars with a grown-up."],
    ] },
  ];
  const GO = { happy: "Open the Happy page", calendar: "Open Calendar", money: "Open Money", bills: "Open Bills", alarms: "Open Alarms", piano: "Open Piano", meals: "Open Dinner plan", lists: "Open Lists" };
  const PTS = { lesson: 10, day: 5, goal: 50 };
  const LESSON = {}; TOPICS.forEach(t => t.L.forEach((l, i) => { LESSON[t.k + (i + 1)] = { t, i, id: t.k + (i + 1), e: l[0], title: l[1], x: l[2], y: l[3], go: l[4] }; }));
  const GOAL_IDEAS = {
    grown: [["Be more patient", "😌"], ["Listen more, talk less", "👂"], ["Save money every week", "💰"], ["Go to bed earlier", "😴"], ["Move my body every day", "🚶"], ["Less phone at home", "📵"], ["Spend more time with {k}", "🧸"], ["Cook more at home", "🍳"], ["Keep the house tidy", "🧹"], ["Learn something new", "📚"]],
    kids: [["Brush my teeth every night", "🦷"], ["Tidy my toys", "🧸"], ["Be kind to friends", "💛"], ["Practise piano", "🎹"], ["Read every day", "📚"], ["Try new foods", "🥦"]],
  };
  const EMOS = ["🌱", "😌", "👂", "💰", "😴", "🚶", "📵", "🍳", "🧹", "📚", "💪", "❤️", "🧸", "🎹", "🦷", "⭐", "🎯", "🌈", "🙏", "🔥"];

  /* ---------- who, and their words ---------- */
  const personOf = id => peopleRaw().find(p => p.id === +id);
  const baseOf = id => { const p = personOf(id); return p && p.of != null && personOf(p.of) ? +p.of : +id; };   // Dad (Work) is still Dad
  const hasKid = () => baseRaw().length > 2;
  const isKid = id => hasKid() && baseOf(id) === +kidId();
  const partnerName = who => {
    const me = baseOf(who), k = hasKid() ? +kidId() : null, others = baseRaw().filter(p => p.id !== me && p.id !== k);
    return others.length === 1 ? pname(others[0].id) : "your partner";
  };
  const kidName = who => hasKid() && !isKid(who) ? pname(kidId()) : "your child";
  const fill = (s, who) => String(s).replace(/\{p\}/g, partnerName(who)).replace(/\{k\}/g, kidName(who));
  const setOf = who => { const v = ST._localPref("growSet:" + who); return v === "kids" || v === "grown" ? v : (isKid(who) ? "kids" : "grown"); };
  const topicsOf = set => TOPICS.filter(t => !!t.kids === (set === "kids"));

  /* ---------- what has been done ---------- */
  const C = () => S().cheers || [];
  const dayOf = ts => iso(new Date(+ts || 0));
  const growCheers = who => C().filter(c => c.row === "grow" && +c.by === +who);
  const lessonCheers = who => growCheers(who).filter(c => typeof c.item === "string" && c.item.indexOf("grow:") === 0);
  const triedMap = who => { const m = {}; lessonCheers(who).forEach(c => { const id = c.item.slice(5); (m[id] = m[id] || []).push(c); }); return m; };
  const growPts = who => growCheers(who).reduce((a, c) => a + Math.max(0, +c.pts || 0), 0);
  function streakOf(days) {
    const set = new Set(days); let d = TODAY(); if (!set.has(d)) d = addDays(d, -1);
    let n = 0; while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  const growStreak = who => streakOf(growCheers(who).filter(c => (+c.pts || 0) > 0).map(c => dayOf(c.at)));
  const goalsOf = who => switched() ? [] : (S().myGrow || []).filter(g => g.kind === "goal" && +g.who === +who)
    .sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (+b.createdAt || 0) - (+a.createdAt || 0));
  const prefsOf = who => (S().myGrow || []).find(g => g.kind === "prefs" && +g.who === +who) || { focus: [] };

  /* today's lesson: one lesson a day per person, the same all day. Topics take turns (the ones picked under "What I want
     to work on" only, if any), lessons not tried yet come first, and "Another lesson" moves along the list. */
  function todays(who) {
    const set = setOf(who), tops = topicsOf(set), focus = (prefsOf(who).focus || []).filter(k => tops.some(t => t.k === k));
    const pool = focus.length ? tops.filter(t => focus.includes(t.k)) : tops;
    const day = Math.floor(Date.parse(TODAY() + "T12:00:00Z") / 864e5), start = (day + baseOf(who)) % pool.length;
    const rot = pool.map((_, i) => pool[(start + i) % pool.length]), tried = triedMap(who), t0 = TODAY();
    const before = id => (tried[id] || []).some(c => dayOf(c.at) < t0);       // tried on an earlier day
    const order = (keep) => { const out = [], max = Math.max(...rot.map(t => t.L.length)); for (let i = 0; i < max; i++) rot.forEach(t => { const id = t.k + (i + 1); if (i < t.L.length && keep(id)) out.push(id); }); return out; };
    let list = order(id => !before(id)); if (!list.length) list = order(() => true);
    return LESSON[list[skipOf(who) % list.length]];
  }
  /* "Another lesson" counts on this phone for today only: {d: day, n: how many times} */
  function skipOf(who) { try { const v = JSON.parse(ST._localPref("growSkip:" + who) || "null"); return v && v.d === TODAY() ? +v.n || 0 : 0; } catch (_) { return 0; } }
  const setSkip = (who, n) => ST._localPref("growSkip:" + who, JSON.stringify({ d: TODAY(), n }));
  const doneToday = (who, id) => (triedMap(who)[id] || []).some(c => dayOf(c.at) === TODAY());

  /* ---------- pictures ---------- */
  const pic = (emo, g, cls) => `<span class="hp-art gr-pic ${cls || ""}" style="--g1:${g[0]};--g2:${g[1]}" aria-hidden="true"><i>${emo}</i></span>`;
  const GOAL_G = ["#D5F5C9", "#5BCF6E"];
  /* the little plant beside the title grows with the person's Grow points: a seed, a sprout, leaves, a flower, a tree */
  const STAGES = [[0, "Seed"], [50, "Sprout"], [150, "Little plant"], [400, "Flower"], [1000, "Tree"]];
  const stageOf = p => { let i = 0; while (i + 1 < STAGES.length && p >= STAGES[i + 1][0]) i++; return i; };
  function plant(stage) {
    const face = `<g class="gr-face"><ellipse cx="42" cy="78" rx="3.4" ry="4.2" fill="#3B2A1A"/><ellipse cx="58" cy="78" rx="3.4" ry="4.2" fill="#3B2A1A"/><circle cx="41" cy="76.6" r="1.2" fill="#fff"/><circle cx="57" cy="76.6" r="1.2" fill="#fff"/><path d="M45 84q5 5 10 0" stroke="#3B2A1A" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="35" cy="83" rx="4" ry="2.4" fill="#FF8DA6" opacity=".8"/><ellipse cx="65" cy="83" rx="4" ry="2.4" fill="#FF8DA6" opacity=".8"/></g>`;
    const pot = `<path d="M24 66h52l-6 30H30z" fill="#E8835A"/><rect x="20" y="60" width="60" height="10" rx="4" fill="#F29B73"/>${face}`;
    const leaf = (x, y, r, s) => `<path d="M${x} ${y}c${-14 * s} -2 ${-22 * s} -12 ${-22 * s} -22c${12 * s} 0 ${20 * s} 8 ${22 * s} 22z" fill="#3DD68C" stroke="#13804A" stroke-width="2" transform="rotate(${r} ${x} ${y})"/>`;
    let top = "";
    if (stage === 0) top = `<ellipse cx="50" cy="58" rx="7" ry="5" fill="#8A5A2B"/><path d="M50 56c0-6 2-9 5-11" stroke="#3DD68C" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    else if (stage === 1) top = `<path d="M50 60V40" stroke="#13804A" stroke-width="3.4" stroke-linecap="round"/>${leaf(50, 44, 0, 1)}${leaf(50, 44, 0, -1)}`;
    else if (stage === 2) top = `<path d="M50 60V24" stroke="#13804A" stroke-width="3.6" stroke-linecap="round"/>${leaf(50, 50, 0, 1)}${leaf(50, 42, 0, -1)}${leaf(50, 32, 0, 1)}${leaf(50, 28, 0, -1)}`;
    else if (stage === 3) top = `<path d="M50 60V24" stroke="#13804A" stroke-width="3.6" stroke-linecap="round"/>${leaf(50, 52, 0, 1)}${leaf(50, 44, 0, -1)}<g class="gr-bloom">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="50" cy="12" rx="6.5" ry="9" fill="#FF7EB8" transform="rotate(${a} 50 21)"/>`).join("")}<circle cx="50" cy="21" r="6" fill="#FFCB2E"/></g>`;
    else top = `<rect x="46" y="30" width="8" height="32" rx="3" fill="#A0643A"/><circle cx="50" cy="24" r="20" fill="#3DD68C" stroke="#13804A" stroke-width="2.4"/><circle cx="34" cy="34" r="12" fill="#3DD68C" stroke="#13804A" stroke-width="2.4"/><circle cx="66" cy="34" r="12" fill="#3DD68C" stroke="#13804A" stroke-width="2.4"/>${[[40, 18], [58, 14], [62, 30], [36, 32], [50, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#FF7EB8"/>`).join("")}`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="gr-sway">${top}</g>${pot}</svg>`;
  }
  const PLANT_SAY = ["Every small step counts 🌱", "You're growing every day ✨", "Try today's lesson below 💪", "Being kind to yourself counts too 💛", "Little and often wins 🐢", "Proud of you! 🌟", "Mistakes help us grow 🌈"];

  /* ---------- the page ---------- */
  function hero(who) {
    const p = growPts(who), st = growStreak(who), tried = Object.keys(triedMap(who)).filter(id => LESSON[id]), set = setOf(who), total = topicsOf(set).reduce((a, t) => a + t.L.length, 0);
    const tried2 = tried.filter(id => !!LESSON[id].t.kids === (set === "kids")).length, stage = stageOf(p);
    const J = window.HHJoy, all = J ? J.pointsBy(who) : p, lv = J ? J.level(all) : null, pct = lv ? Math.round(100 * (all - lv.from) / Math.max(1, lv.to - lv.from)) : 0;
    return `<section class="hp-hero gr-hero">
      <div class="gr-titlerow"><div class="grow"><h2 class="hp-title">Grow, ${esc(pname(who))}</h2><p class="sub gr-lead">A tiny lesson a day. Try one small thing, and get a little better every day.</p></div>
       <button class="gr-plant s${stage}" data-act="grPlant" aria-label="Your plant: ${esc(STAGES[stage][1])}">${plant(stage)}</button></div>
      <div class="gr-stats"><div><b class="num">${tried2}</b><span>of ${total} lessons tried</span></div><div><b class="num">${p.toLocaleString("en-AU")}</b><span>grow points</span></div><div><b class="num">${st ? "🔥 " + st : "0"}</b><span>day${st === 1 ? "" : "s"} in a row</span></div></div>
      ${lv ? `<div class="hp-level"><span class="hp-lvn">Lv ${lv.n}</span><div class="grow"><div class="row between"><b>${esc(lv.name)}</b><span class="sub num">${all.toLocaleString("en-AU")} pts</span></div><div class="hp-bar"><i style="width:${pct}%"></i></div><span class="sub">Grow points count on the Happy page too</span></div></div>` : ""}
    </section>`;
  }
  function todayCard(who) {
    const l = todays(who), done = doneToday(who, l.id), go = l.go && GO[l.go];
    return `<section class="gr-today${done ? " done" : ""}" style="--g1:${l.t.g[0]};--g2:${l.t.g[1]}">
      <div class="gr-th"><span class="gr-tag">${done ? "✓ Done today" : "Today's lesson"}</span><button class="gr-topic" data-act="grTopic" data-k="${l.t.k}">${l.t.emo} ${esc(l.t.name)}</button></div>
      <div class="gr-tbody">${pic(l.e, l.t.g, "big")}<h2>${esc(fill(l.title, who))}</h2></div>
      <ul class="gr-learn">${l.x.map(s => `<li>${esc(fill(s, who))}</li>`).join("")}</ul>
      <div class="gr-try"><b>Try today</b><p>${esc(fill(l.y, who))}</p>${go ? `<button class="link" data-go="${l.go}">${esc(go)} ›</button>` : ""}</div>
      ${done ? `<p class="gr-well">Well done! Come back tomorrow for a new one, or try another now.</p>` : ""}
      <div class="row gr-btns">${done ? `<button class="primary hp-go grow" data-act="grNext">Another lesson</button>` : `<button class="primary hp-go grow" data-act="grTry" data-id="${l.id}">I tried it! +${PTS.lesson}</button><button class="ghost gr-skip" data-act="grNext" aria-label="Show another lesson">Another</button>`}</div>
    </section>`;
  }
  function goalCard(g) {
    const n = (g.days || []).length, st = streakOf(g.days || []), today = (g.days || []).includes(TODAY());
    return `<button class="hp-card gr-goal${g.done ? " done" : ""}" data-act="grGoal" data-id="${esc(g.id)}">${pic(esc(g.emo || "🌱"), GOAL_G)}${g.done || today ? `<span class="hp-tick" aria-hidden="true">✓</span>` : ""}<b>${esc(g.title)}</b><span class="hp-meta">${g.done ? "<span>Got better 🎉</span>" : n ? `<span>${st > 1 ? "🔥 " + st + " days · " : ""}${n} day${n === 1 ? "" : "s"} in all</span>` : "<span>Tap when you work on it</span>"}</span></button>`;
  }
  function goals(who) {
    const head = `<div class="hp-h"><h2>Things I want to get better at</h2></div><p class="sub gr-lock">🔒 Only you can see these</p>`;
    if (switched()) return `<section class="hp-sec">${head}<p class="sub gr-note">Goals are private to each person. They show on ${esc(pname(who))}'s own phone.</p></section>`;
    const list = goalsOf(who), set = setOf(who), have = new Set(list.map(g => (g.title || "").toLowerCase()));
    const ideas = list.length < 4 ? GOAL_IDEAS[set].map(([t, e]) => [fill(t, who), e]).filter(([t]) => !have.has(t.toLowerCase())).slice(0, 5 - Math.min(list.length, 3)) : [];
    return `<section class="hp-sec">${head}<div class="hp-row" data-keepx="grgoals-${who}"><button class="hp-card add" data-act="grAddGoal"><span class="hp-art plus"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 30v40M30 50h40" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg></span><b>Add a goal</b><span class="hp-meta"><span>Something to improve</span></span></button>${list.map(goalCard).join("")}${ideas.map(([t, e]) => `<button class="hp-card idea" data-act="grIdea" data-k="${esc(t)}" data-e="${esc(e)}">${pic(e, GOAL_G)}<b>${esc(t)}</b><span class="hp-meta"><span>Idea · tap to add</span></span></button>`).join("")}</div></section>`;
  }
  function topicRow(t, who, tried, todayId) {
    const n = t.L.filter((_, i) => tried[t.k + (i + 1)]).length;
    return `<section class="hp-sec" id="gr-${t.k}"><div class="hp-h"><h2>${t.emo} ${esc(t.name)}</h2><span class="sub">${n ? n + " of " + t.L.length + " tried" : t.L.length + " lessons"}</span></div>
      <div class="hp-row" data-keepx="gr-${t.k}-${who}">${t.L.map((l, i) => { const id = t.k + (i + 1), did = !!tried[id]; return `<button class="hp-card gr-les${did ? " done" : ""}${id === todayId ? " now" : ""}" data-act="grOpen" data-id="${id}">${pic(l[0], t.g)}${did ? `<span class="hp-tick" aria-hidden="true">✓</span>` : id === todayId ? `<span class="gr-now" aria-hidden="true">Today</span>` : ""}<b>${esc(fill(l[1], who))}</b><span class="hp-meta">${did ? `<span>Tried ${tried[id].length > 1 ? tried[id].length + " times" : "✓"}</span>` : `<span class="hp-pts">+${PTS.lesson}</span>`}</span></button>`; }).join("")}</div></section>`;
  }
  window.viewGrow = function () {
    const who = viewId(), set = setOf(who), tried = triedMap(who), focus = prefsOf(who).focus || [], tops = topicsOf(set);
    const pick = tops.filter(t => focus.includes(t.k)), rest = tops.filter(t => !focus.includes(t.k)), todayId = todays(who).id;
    const seg = `<div class="seg gr-set" role="tablist"><button class="${set === "grown" ? "on" : ""}" role="tab" aria-selected="${set === "grown"}" data-act="grSet" data-k="grown">Grown-up lessons</button><button class="${set === "kids" ? "on" : ""}" role="tab" aria-selected="${set === "kids"}" data-act="grSet" data-k="kids">Kids' lessons</button></div>`;
    return `${tabBack("grow")}<div class="gr-page">${hero(who)}${todayCard(who)}${goals(who)}
      <div class="gr-allh"><h2>All lessons</h2><button class="link" data-act="grFocus">${pick.length ? "My topics: " + pick.length + " ›" : "Choose my topics ›"}</button></div>${seg}
      ${[...pick, ...rest].map(t => topicRow(t, who, tried, todayId)).join("")}
      <p class="sub gr-foot">These are friendly tips for everyday life, not professional advice. For health, money or big worries, talk to your GP or a counsellor.</p></div>`;
  };

  /* ---------- small helpers for other pages: More and Home ---------- */
  window.growTileSub = () => { const who = viewId(), st = growStreak(who); return st ? "🔥 " + st + " day" + (st === 1 ? "" : "s") + " in a row" : "A tiny life lesson a day"; };
  window.growHomeStrip = () => {
    const who = viewId(), l = todays(who), done = doneToday(who, l.id);
    return `<button class="gr-strip${done ? " done" : ""}" data-go="grow" style="--g1:${l.t.g[0]};--g2:${l.t.g[1]}"><span class="gr-se" aria-hidden="true">${done ? "✅" : l.e}</span><span class="grow"><span class="gr-sl">${done ? "Today's lesson done!" : "🌱 Today's lesson"}</span><b>${esc(fill(l.title, who))}</b></span><span class="gr-sgo" aria-hidden="true">›</span></button>`;
  };

  /* ---------- sheets ---------- */
  function lessonSheet(id) {
    const l = LESSON[id]; if (!l) return; const who = viewId(), list = triedMap(who)[id] || [], done = doneToday(who, id), go = l.go && GO[l.go];
    openSheet(`${sheetHead(esc(l.t.emo + " " + l.t.name))}<div class="hp-big">${pic(l.e, l.t.g, "big")}</div>
      <h2 class="hp-sheet-t">${esc(fill(l.title, who))}</h2>
      <ul class="gr-learn">${l.x.map(s => `<li>${esc(fill(s, who))}</li>`).join("")}</ul>
      <div class="gr-try"><b>Try today</b><p>${esc(fill(l.y, who))}</p>${go ? `<button class="link" data-go="${l.go}">${esc(go)} ›</button>` : ""}</div>
      ${list.length ? `<p class="sub hp-c">Tried ${list.length === 1 ? "once" : list.length + " times"} · last ${esc(ago(Math.max(...list.map(c => +c.at || 0))))}</p>` : ""}
      ${done ? `<button class="primary hp-go" disabled>✓ Tried today</button>` : `<button class="primary hp-go" data-act="grTry" data-id="${id}">I tried it! +${PTS.lesson}</button>`}
      ${switched() ? "" : `<button class="ghost" data-act="grAsGoal" data-id="${id}">Make it one of my goals</button>`}`);
  }
  function goalSheet(id) {
    const g = (S().myGrow || []).find(x => x.id === id); if (!g) return;
    const days = g.days || [], n = days.length, st = streakOf(days), today = days.includes(TODAY());
    const week = [...Array(7)].map((_, i) => addDays(TODAY(), i - 6));
    openSheet(`${sheetHead("My goal")}<div class="hp-big">${pic(esc(g.emo || "🌱"), GOAL_G, "big")}</div>
      <h2 class="hp-sheet-t">${esc(g.title)}</h2>${g.note ? `<p class="hp-note">${esc(g.note)}</p>` : ""}
      <div class="gr-week" aria-label="Days you worked on it this week">${week.map(d => `<span class="${days.includes(d) ? "on" : ""}${d === TODAY() ? " today" : ""}"><i>${days.includes(d) ? "✓" : ""}</i>${esc(new Date(d + "T12:00:00").toLocaleDateString("en-AU", { weekday: "narrow" }))}</span>`).join("")}</div>
      <p class="sub hp-c">${g.done ? "You got better at this " + esc(ago(+g.doneAt || 0)) + " 🎉" : n ? "Worked on it " + n + " day" + (n === 1 ? "" : "s") + (st > 1 ? " · 🔥 " + st + " in a row" : "") : "Each day you work on it, tap the button. Little steps add up."}</p>
      ${g.done ? `<button class="ghost" data-act="grReopen" data-id="${esc(id)}">Keep working on it</button>` : `${today ? `<button class="primary hp-go" disabled>✓ Worked on it today</button>` : `<button class="primary hp-go" data-act="grDay" data-id="${esc(id)}">I worked on it today +${PTS.day}</button>`}
      <button class="ghost gr-gotit" data-act="grWin" data-id="${esc(id)}">🎉 I got better at this! +${PTS.goal}</button>`}
      <div class="row" style="gap:8px"><button class="ghost grow" data-act="grEdit" data-id="${esc(id)}">Edit</button><button class="ghost grow hp-del" data-act="grDel" data-id="${esc(id)}">Delete</button></div>`);
  }
  function goalEdit(id, preset) {
    const who = viewId(), g = id ? (S().myGrow || []).find(x => x.id === id) : null; preset = preset || {};
    let emo = (g && g.emo) || preset.e || "🌱";
    const ideas = GOAL_IDEAS[setOf(who)].map(([t, e]) => [fill(t, who), e]);
    openSheet(`${sheetHead(g ? "Edit goal" : "Something to get better at")}<form id="grForm" class="stack" autocomplete="off" novalidate>
      <div class="hp-big small" id="grPrev">${pic(esc(emo), GOAL_G, "big")}</div>
      <label class="fld"><span>What do you want to get better at?</span><input id="grT" maxlength="80" value="${esc((g && g.title) || preset.t || "")}" placeholder="e.g. Be more patient in the morning" enterkeyhint="done"></label>
      ${g ? "" : `<div class="chips gr-ideas">${ideas.map(([t, e]) => `<button type="button" class="chip" data-t="${esc(t)}" data-e="${esc(e)}">${esc(e)} ${esc(t)}</button>`).join("")}</div>`}
      <div class="fld"><span>Picture</span><div class="gr-emos">${EMOS.map(e => `<button type="button" class="${e === emo ? "on" : ""}" data-e="${e}" aria-label="${e}">${e}</button>`).join("")}</div></div>
      <label class="fld"><span>Why it matters to you (optional)</span><input id="grN" maxlength="140" value="${esc((g && g.note) || "")}" placeholder="e.g. So mornings feel happy for everyone"></label>
      <p class="sub" style="margin:0">🔒 Only you can see your goals.</p>
      <button class="primary" type="submit">${g ? "Save" : "Add goal"}</button></form>`, sh => {
      const t = sh.querySelector("#grT"), prev = sh.querySelector("#grPrev");
      const setEmo = e => { emo = e; prev.innerHTML = pic(esc(e), GOAL_G, "big"); sh.querySelectorAll(".gr-emos button").forEach(b => b.classList.toggle("on", b.dataset.e === e)); };
      sh.querySelector(".gr-emos").onclick = e => { const b = e.target.closest("[data-e]"); if (b) setEmo(b.dataset.e); };
      const ch = sh.querySelector(".gr-ideas"); if (ch) ch.onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; t.value = b.dataset.t; setEmo(b.dataset.e); };
      sh.querySelector("#grForm").onsubmit = e => {
        e.preventDefault(); const title = t.value.trim(); if (!title) { t.focus(); toast("Write your goal first"); return; }
        const note = sh.querySelector("#grN").value.trim();
        if (g) { ST.patch("myGrow", g.id, { title, emo, note }); closeSheet(); toast("Saved"); }
        else { ST.add("myGrow", { kind: "goal", who, title, emo, note, days: [], done: false }); closeSheet(); toast("Goal added. You've got this!"); }
      };
      if (!g && !preset.t) setTimeout(() => { try { t.focus(); } catch (_) { } }, 60);
    });
  }
  function focusSheet() {
    const who = viewId(), tops = topicsOf(setOf(who)); let pick = (prefsOf(who).focus || []).filter(k => tops.some(t => t.k === k));
    openSheet(`${sheetHead("What I want to work on")}<p class="sub" style="margin:0">Pick the topics that matter most to you now. Today's lesson will come from these, and they show first. Pick none to get a mix of everything.</p>
      <div class="gr-focus">${tops.map(t => `<button type="button" class="${pick.includes(t.k) ? "on" : ""}" data-k="${t.k}" style="--g1:${t.g[0]};--g2:${t.g[1]}" aria-pressed="${pick.includes(t.k)}"><span>${t.emo}</span>${esc(t.name)}</button>`).join("")}</div>
      <button class="primary" type="button" id="grFocusSave">Save</button>`, sh => {
      sh.querySelector(".gr-focus").onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k; pick = pick.includes(k) ? pick.filter(x => x !== k) : [...pick, k]; b.classList.toggle("on", pick.includes(k)); b.setAttribute("aria-pressed", pick.includes(k)); };
      sh.querySelector("#grFocusSave").onclick = () => {
        const old = prefsOf(who), keep = (old.focus || []).filter(k => !tops.some(t => t.k === k));   // the other set's picks stay
        ST.merge("myGrow", "prefs-" + who, { kind: "prefs", who, focus: [...keep, ...pick] });
        setSkip(who, 0); closeSheet(); toast(pick.length ? "Lessons will come from your topics" : "You'll get a mix of everything");
      };
    });
  }

  /* ---------- doing things ---------- */
  function cheer(c, done) {
    const who = viewId(), J = window.HHJoy, before = J ? J.pointsBy(who) : 0;
    const id = ST.add("cheers", { to: 0, row: "grow", art: "star", at: Date.now(), item: c.item, title: c.title, pts: c.pts, emo: c.emo });
    celebrate(c, who, before, before + (+c.pts || 0));
    setTimeout(() => toast("+" + c.pts + " grow points", "Undo", () => { ST.del("cheers", id); done && done(); toast("Undone"); }), 400);
  }
  function tryLesson(id) {
    const l = LESSON[id], who = viewId(); if (!l || doneToday(who, id)) return;
    closeSheet();
    cheer({ item: "grow:" + id, title: fill(l.title, who), pts: PTS.lesson, emo: l.e, g: l.t.g, words: pickWords() });
  }
  const WORDS = ["You tried it!", "Well done!", "Growing strong!", "Brilliant!", "Little step, big win!", "Keep it up!"];
  const pickWords = () => WORDS[Math.floor(Math.random() * WORDS.length)];
  let celeT = 0;
  function celebrate(c, who, before, after) {
    const w = document.querySelector(".wrap"); if (!w) return;
    const old = document.getElementById("hpCele"); if (old) old.remove();
    const J = window.HHJoy, up = J ? J.level(after).n > J.level(before).n : false, lv = J ? J.level(after) : null, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = c.g || GOAL_G;
    const el = document.createElement("div"); el.id = "hpCele"; el.className = "hp-cele gr-cele"; el.setAttribute("role", "status");
    el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="hp-cele-card">${pic(esc(c.emo || "🌱"), g, "huge")}<b class="hp-plus num">+${+c.pts || 0}</b><p class="hp-words">${esc(c.words || "Well done!")}</p><p class="hp-sm">${esc(c.title)}</p>${up && lv ? `<p class="hp-up">Level up! ${esc(pname(who))} is now ${esc(lv.name)} ✨</p>` : lv ? `<p class="hp-sm">${esc(pname(who))} · Lv ${lv.n} ${esc(lv.name)} · ${after.toLocaleString("en-AU")} pts</p>` : ""}<span class="hp-tapclose">Tap to close</span></div>`;
    w.append(el);
    const close = () => { clearTimeout(celeT); el.classList.add("out"); setTimeout(() => el.remove(), 260); };
    el.onclick = close; celeT = setTimeout(close, up ? 5200 : 3600);
    try { J && J.chime(up); } catch (_) { }
    try { navigator.vibrate && navigator.vibrate(up ? [30, 40, 30, 40, 60] : 30); } catch (_) { }
    if (calm || !window.confetti || !confetti.create) return;
    try {
      const fire = confetti.create(el.querySelector("canvas"), { resize: true }), cols = g.concat(["#3DD68C", "#FFE14D", "#FFFFFF", "#7DBBFF"]);
      fire({ particleCount: 80, spread: 80, startVelocity: 40, origin: { y: 0.62 }, colors: cols });
      setTimeout(() => fire({ particleCount: 40, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: cols }), 220);
      setTimeout(() => fire({ particleCount: 40, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: cols }), 380);
      if (up) setTimeout(() => fire({ particleCount: 140, spread: 160, startVelocity: 48, origin: { y: 0.4 }, shapes: ["star"], colors: ["#FFE14D", "#FFCB2E", "#FFFFFF"] }), 700);
    } catch (_) { }
  }
  function plantTap(b) {
    const svgEl = b.querySelector("svg"); try { window.HHDance && HHDance.play(svgEl, { duration: 1100 }); } catch (_) { }
    const old = document.querySelector(".gr-say"); if (old) old.remove();
    const say = document.createElement("span"); say.className = "hp-say gr-say"; say.setAttribute("role", "status"); say.textContent = PLANT_SAY[Math.floor(Math.random() * PLANT_SAY.length)];
    b.parentNode.appendChild(say); setTimeout(() => say.remove(), 2600);
  }
  let delArm = "";
  window.grAct = function (act, a) {
    const id = a.dataset.id, who = viewId();
    switch (act) {
      case "grTry": return tryLesson(id);
      case "grOpen": return lessonSheet(id);
      case "grNext": { setSkip(who, skipOf(who) + 1); render(); const c = document.querySelector(".gr-today"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
      case "grSet": ST._localPref("growSet:" + who, a.dataset.k); return render();
      case "grTopic": { const el = document.getElementById("gr-" + a.dataset.k); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
      case "grPlant": return plantTap(a);
      case "grFocus": return focusSheet();
      case "grAddGoal": return goalEdit(null);
      case "grIdea": return goalEdit(null, { t: a.dataset.k, e: a.dataset.e });
      case "grAsGoal": { const l = LESSON[id]; if (!l) return; closeSheet(); return setTimeout(() => goalEdit(null, { t: fill(l.title, who), e: EMOS.includes(l.e) ? l.e : "🌱" }), 60); }
      case "grGoal": return goalSheet(id);
      case "grEdit": closeSheet(); return setTimeout(() => goalEdit(id), 60);
      case "grDay": {
        const g = (S().myGrow || []).find(x => x.id === id); if (!g) return; const days = g.days || []; if (days.includes(TODAY())) return;
        closeSheet(); ST.patch("myGrow", id, { days: [...days, TODAY()] });
        return cheer({ item: "goal", title: "Worked on a goal", pts: PTS.day, emo: g.emo || "🌱", words: "Step by step!" }, () => ST.patch("myGrow", id, { days }));
      }
      case "grWin": {
        const g = (S().myGrow || []).find(x => x.id === id); if (!g) return;
        closeSheet(); ST.patch("myGrow", id, { done: true, doneAt: Date.now() });
        return cheer({ item: "goal", title: "Got better at a goal", pts: PTS.goal, emo: "🏆", g: ["#FFE7A3", "#FFCB2E"], words: "You got better!" }, () => ST.patch("myGrow", id, { done: false, doneAt: null }));
      }
      case "grReopen": closeSheet(); ST.patch("myGrow", id, { done: false, doneAt: null }); return toast("Back on your list");
      case "grDel": {
        const g = (S().myGrow || []).find(x => x.id === id); if (!g) return;
        if (delArm !== id) { delArm = id; a.classList.add("arm"); a.textContent = "Tap again to delete"; setTimeout(() => { if (delArm === id) { delArm = ""; a.classList.remove("arm"); a.textContent = "Delete"; } }, 3000); return; }
        delArm = ""; const keep = Object.assign({}, g); delete keep.id; ST.del("myGrow", id); closeSheet();
        return toast("Goal deleted", "Undo", () => ST.put("myGrow", id, keep));
      }
    }
  };
  window.grLessons = LESSON; // for tests
  if (location.hash.replace("#", "") === "grow") render(); // the page was opened before this file had loaded
})();
