import { aboutHero, aboutStoryImage, aboutFinal } from '../../assets/images/about';
import Reveal from '../../components/Reveal/Reveal';
import styles from './About.module.css';

export default function About() {
  return (
    <main>
      <section className={styles.hero}>
        <img src={aboutHero} alt="About NOIR FORM" className={styles['hero-image']} />
        <div className={styles['hero-overlay']} />
        <Reveal as="h1" className={styles['hero-title']}>About NOIR FORM</Reveal>
      </section>

      <Reveal as="section" className="section-padding" delay={1}>
        <div className="container">
          <div className={styles.story}>
            <Reveal className={styles['story-text']} delay={1}>
              <div className={styles['story-text-eyebrow']}>Our Story</div>
              <h2 className={styles['story-text-title']}>
                Built on the belief that simplicity lasts.
              </h2>
              <div className={styles['story-text-body']}>
                <p>
                  NOIR FORM was founded in 2021 with a simple premise: clothing
                  should be considered, functional and timeless. We design for the
                  everyday—for the commute, for long days, for moments that don't
                  make it to social media.
                </p>
                <p>
                  Our approach is quiet. We avoid seasonal spectacle in favor of
                  refining silhouettes year after year. A slightly better shoulder
                  line. A more considered fabric. Details that you feel rather than
                  see.
                </p>
                <p>
                  We work with a small network of mills and factories, selected over
                  years of collaboration. Every piece is produced in limited runs,
                  with attention paid to the people, the materials and the planet.
                </p>
                <p>
                  This isn't fast fashion. This is clothing you'll wear for seasons,
                  not weeks. Clothing that ages with you.
                </p>
              </div>
            </Reveal>
            <Reveal className={styles['story-image-wrap']} delay={2}>
              <img src={aboutStoryImage} alt="Our atelier" className={styles['story-image']} />
            </Reveal>
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className={styles.philosophy}>
        <h2 className={styles['philosophy-title']}>
          Less Noise.<br />Better Design.
        </h2>
        <p className={styles['philosophy-sub']}>
          We believe clothing should be considered, functional and timeless.
          Pieces that work as hard as you do, season after season.
        </p>
      </Reveal>

      <Reveal as="section">
        <div className={styles['final-image']}>
          <img src={aboutFinal} alt="NOIR FORM collection" />
        </div>
      </Reveal>
    </main>
  );
}
