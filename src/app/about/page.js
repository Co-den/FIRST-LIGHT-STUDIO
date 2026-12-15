import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Reveal } from "@/components/Motion";

export const metadata = {
  title: "About",
  description: "First Light Studios is a Christian, faith-based creative studio bringing the Gospel, biblical values, and Christ-centred storytelling into the world of comics and webtoons.",
};

const intro = [
  "Every story begins somewhere. Every creative vision starts with a spark of inspiration, and every light has a purpose: to shine in the darkness. At First Light Studios, we believe that creativity is a gift from God, storytelling is a powerful means of communication, and the stories we create can be used to inspire hope, encourage faith, reveal truth, and point hearts toward Jesus Christ.",
  "We are First Light Studios, a Christian, faith-based creative studio dedicated to bringing the Gospel, biblical values, and Christ-centred storytelling into the world of comics and webtoons. Our vision is to build a creative home where Christian artists, writers, illustrators, and storytellers can use their God-given talents to create meaningful stories that entertain, inspire, challenge, and encourage people in their walk with God.",
  "We believe that art can be more than beautiful illustrations, and stories can be more than entertainment. When creativity is guided by faith and rooted in biblical truth, it can become a powerful way to communicate hope, explore the human experience, reflect God's goodness, and remind people of the transforming power of His love.",
];

const sections = [
  { title: "Our foundation: Jesus Christ", paras: [
    "At the heart of First Light Studios is Jesus Christ, the Light of the World.",
    "In John 8:12, Jesus declares, “I am the light of the world: he that followeth me shall not walk in darkness, but shall have the light of life.”",
    "This truth is central to who we are and what we hope to accomplish. We want our work to reflect the light of Christ in a world that desperately needs hope, truth, love, and direction. Our purpose is not simply to place Christian references into stories, but to build narratives whose foundations, themes, and messages are shaped by the Christian faith.",
    "Through the stories we publish and the creative community we cultivate, we aspire to explore themes such as faith in difficult seasons, the power of prayer, forgiveness, grace, redemption, sacrifice, courage, obedience to God, spiritual growth, and the victory of hope over despair.",
    "We want to tell stories that remind readers that God remains faithful, that His grace is sufficient, that forgiveness is possible through Christ, and that no matter how dark a situation may appear, the light of God is never overcome by darkness.",
    "Our ultimate desire is for our creative work to honour God and encourage people to look beyond the story itself to the eternal truths found in His Word.",
  ] },
  { title: "Our mission: telling stories that glorify God", paras: [
    "Our mission is to create and support original Christian comics and webtoons that combine compelling storytelling, artistic excellence, and biblical values.",
    "We believe that Christian stories do not have to be limited to one genre or style. Faith-based storytelling can take readers on extraordinary adventures, introduce them to unforgettable characters, explore imagined worlds, portray personal struggles, and communicate profound spiritual truths.",
    "A story can follow a courageous hero who learns to trust God when everything seems impossible. It can explore the journey of someone seeking forgiveness after making terrible mistakes. It can portray the struggle between pride and humility, revenge and forgiveness, fear and faith, or selfish ambition and sacrificial love.",
    "It can also be an imaginative adventure filled with action, mystery, suspense, friendship, and discovery, while remaining grounded in a worldview shaped by Christian truth.",
    "We want to create room for stories that demonstrate how faith influences the choices people make, how character is developed through trials, how grace transforms lives, and how courage can mean standing for what is right even when doing so comes at a cost.",
    "Above all, we want to create stories that honour God rather than glorify sin, celebrate truth rather than celebrate deception, and inspire readers to reflect on the values that shape their lives.",
  ] },
  { title: "A home for Christian artists and storytellers", paras: [
    "We believe that God has given people different gifts, talents, and abilities, and that these gifts can be used to serve others and bring glory to Him.",
    "First Light Studios exists to provide a dedicated creative space for artists and storytellers who want their work to reflect their Christian faith.",
    "Whether you are an illustrator bringing characters to life, a writer developing an original storyline, a comic creator building an entire fictional universe, or a visual storyteller with a message to share, we believe your creativity can contribute to something meaningful.",
    "We are building a platform specifically for faith-based artists who want to create and share comics and webtoons that align with our Christian mission. We want to encourage creators to pursue excellence in their craft while remaining intentional about the values, themes, and messages communicated through their work.",
    "Our vision is to see Christian creatives develop original characters, explore new artistic styles, build imaginative worlds, and tell stories that can reach readers across cultures and generations.",
    "We believe that the Christian creative community has room for innovation, originality, and excellence. Our faith is not a limitation on imagination; it is the foundation from which we create with purpose.",
    "As Colossians 3:23 reminds us, whatever we do, we should do it heartily, as unto the Lord. This is the spirit we want to bring to our work: a commitment to creativity, discipline, excellence, and service to God.",
  ] },
  { title: "Faith does not mean the absence of struggle", paras: [
    "At First Light Studios, we understand that meaningful Christian storytelling does not require every character to be perfect or every journey to be easy.",
    "The Bible itself contains accounts of people who experienced fear, doubt, grief, temptation, failure, persecution, and seasons of waiting. Yet throughout Scripture, we see God's faithfulness, His mercy, His justice, and His power to redeem.",
    "We want to explore stories that honestly portray the struggles of human life while pointing toward the hope found in Christ.",
    "We want to tell stories about characters who must learn to forgive when they have been hurt, choose integrity when dishonesty seems easier, remain faithful when circumstances become difficult, and trust God's promises when the future is uncertain.",
    "We want to explore redemption without pretending that sin has no consequences, grace without treating it as permission to do wrong, and courage without suggesting that fear never exists.",
    "Christian characters can face real challenges, make difficult decisions, experience the consequences of their actions, and grow through repentance, wisdom, fellowship, and faith.",
    "These are the kinds of journeys that can make stories both compelling and spiritually meaningful. We want our readers to encounter characters whose experiences encourage reflection, strengthen hope, and remind them that spiritual growth is often a journey of learning to depend more fully on God.",
  ] },
];

const values = [
  ["Truth", "We value stories that respect the authority of Scripture and take the Christian faith seriously. We want our work to encourage readers to seek truth, exercise discernment, and develop a deeper understanding of biblical principles."],
  ["Grace", "We believe in the life-changing message of God's grace through Jesus Christ. We want to tell stories that explore repentance, forgiveness, restoration, and the possibility of a transformed life."],
  ["Love", "Jesus taught His followers to love God and love their neighbours. We want our stories to reflect compassion, kindness, humility, patience, and the willingness to serve others."],
  ["Redemption", "We believe that the Gospel is a message of redemption. We want to explore journeys from brokenness to restoration, from guilt to repentance, and from hopelessness to renewed faith, always recognising that salvation is found in Jesus Christ."],
  ["Courage", "We want to celebrate the courage to stand for truth, defend what is right, resist temptation, and remain faithful even when doing so is difficult."],
  ["Excellence", "We believe that work created to honour God deserves care, dedication, thoughtful storytelling, and a commitment to continual improvement."],
];

const vision = {
  title: "A vision to reach readers through Christ-centred storytelling",
  paras: [
    "Stories travel. They cross languages, cultures, generations, and geographical boundaries. A character's struggle can resonate with someone thousands of miles away, while a story's message can encourage a reader at exactly the moment they need hope.",
    "We envision First Light Studios growing into a creative platform where original Christian comics and webtoons can reach readers around the world.",
    "We want to contribute to a future in which readers can discover engaging visual stories that respect their faith, Christian artists can find a home for their work, and new generations of storytellers can explore how their talents can be used for God's glory.",
    "Our vision extends beyond producing comics. We hope to encourage a culture in which Christian creativity is taken seriously, artistic skill is developed with excellence, and storytelling becomes an intentional way of communicating meaningful values.",
    "We know that this journey requires patience, learning, collaboration, and dedication. We are taking steps toward building that future, one story, one illustration, one character, and one creative vision at a time.",
    "We do not claim that a comic or webtoon can replace Scripture, Christian fellowship, prayer, or discipleship. Rather, we see faith-based storytelling as a creative avenue through which biblical values and Christ-centred themes can be explored and shared.",
    "Our prayer is that the work we produce will encourage people, strengthen the creative community, and ultimately bring honour to the God who gives us the ability to create.",
  ],
};

const creatives = {
  title: "To every Christian creative: your gift has purpose",
  paras: [
    "Perhaps you have a story in your heart that you have not yet found the courage to tell.",
    "Perhaps you have spent years drawing characters, imagining worlds, writing scripts, or developing ideas that you hope to share with others.",
    "Perhaps you have wondered whether your love for comics, illustration, animation, or storytelling can become part of your service to God.",
    "We believe that creativity and Christian faith can work together in meaningful ways. Your talents can be developed, your skills can grow, and your imagination can be directed toward work that reflects your convictions and serves others.",
    "You do not have to choose between pursuing artistic excellence and taking your faith seriously. We want to encourage Christian creatives to approach their craft with both conviction and excellence, remembering that the gifts we possess can be used in service to something greater than ourselves.",
    "First Light Studios is being built with this vision in mind: a place for faith-based artists and storytellers to create, share, and grow through stories that carry purpose.",
    "If you are passionate about Christian comics, meaningful webtoons, and stories that honour Jesus Christ, we invite you to follow our journey.",
  ],
};

const identity = [
  "A creative home founded on faith.",
  "A growing vision inspired by the Gospel.",
  "A platform dedicated to faith-based comics and webtoons.",
  "A space where imagination is guided by purpose, stories are shaped by Christian values, and creativity becomes an opportunity to glorify God.",
];

const h2 = "text-2xl sm:text-3xl";
const p = "mt-4 leading-relaxed text-mist";

function Block({ title, paras }) {
  return (
    <Reveal as="section">
      <h2 className={h2}>{title}</h2>
      {paras.map((t) => <p key={t} className={p}>{t}</p>)}
    </Reveal>
  );
}

export default function About() {
  return (
    <>
      <PageHeader title="About First Light Studios" intro="Where faith meets creativity and stories shine with purpose." />
      <div className="mx-auto grid max-w-3xl gap-14 px-5 pb-24">
        <Reveal as="section">
          <blockquote className="border-l-2 border-sun pl-5 text-xl italic text-white/90">
            “In the beginning was the Word...”
            <footer className="mt-2 text-sm not-italic text-mist">John 1:1</footer>
          </blockquote>
          {intro.map((t) => <p key={t} className={p}>{t}</p>)}
        </Reveal>

        {sections.map((s) => <Block key={s.title} {...s} />)}

        <Reveal as="section">
          <h2 className={h2}>Our values: truth, grace, love, and redemption</h2>
          <p className={p}>Everything we hope to build at First Light Studios is guided by our desire to honour Christ.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {values.map(([t, d]) => (
              <li key={t} className="rounded-xl bg-midnight p-5"><h3 className="text-lg text-sun">{t}</h3><p className="mt-2 text-sm leading-relaxed text-mist">{d}</p></li>
            ))}
          </ul>
          <p className={p}>These values are not merely themes we hope to include in our comics. They are principles that shape the kind of creative community we want to build.</p>
        </Reveal>

        <Block {...vision} />
        <Block {...creatives} />

        <Reveal as="section" className="rounded-2xl bg-midnight p-6 sm:p-8">
          <h2 className={h2}>This is First Light Studios.</h2>
          <ul className="mt-5 grid gap-2 text-lg">{identity.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className={p}>We are here to tell stories that matter, support creatives who share this vision, and explore the endless possibilities of Christ-centred storytelling.</p>
          <p className={p}>The journey is only beginning, and we look forward to seeing what God will do through the gifts, ideas, and stories of this creative community.</p>
          <p className={p}>Let us create with purpose. Let us tell stories with conviction. Let us pursue excellence with humility. And above all, let everything we do point back to the One who is the source of all light.</p>
          <p className={p}>As Matthew 5:16 teaches, let your light shine before others, so that they may see your good works and glorify your Father in heaven.</p>
          <p className="mt-6 text-lg font-bold text-sun">Faith at the foundation. Creativity with purpose. Stories that shine His light.</p>
          <p className="mt-4 text-sm text-mist">Join us as we build a home for Christian comics, faith-based artists, and Christ-centred webtoons.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/comics" className="btn btn-primary">Explore Our Stories</Link>
            <Link href="/creator" className="btn">Join as a Creator</Link>
            <Link href="/legal/publishing-guidelines" className="btn">Publishing guidelines</Link>
          </div>
        </Reveal>
      </div>
    </>
  );
}
