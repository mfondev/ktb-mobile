import { Legal } from '@/components/legal';

export default function Privacy() {
  return (
    <Legal title="What is yours stays yours" about="This version of KTB keeps everything on this phone. Nothing is sent to a server." parts={[
      { title: 'What KTB keeps', text: 'Your email, name, username, goal and photo. Your workouts, sets and notes. Your meals, weight, measurements and body photos. Your messages. KTB keeps them so that the app can show them to you.' },
      { title: 'Who can see it', text: 'Partners see your name, username, photo and plate colour, the workouts you do with them, and what you send in chat. Weight, measurements, food and body photos are only for you, unless you send one yourself.' },
      { title: 'Body photos', text: 'They are never shared in one tap. Before one is sent, KTB shows you the photo and the name of the person who gets it. Your phone hides them in the app switcher.' },
      { title: 'AI estimates', text: 'With your permission, meal words, meal photos and scale photos would go to an AI service. In this version the answers are samples that are made on your phone. You can take the permission back in Settings.' },
      { title: 'Apple Health', text: 'KTB shows sample data for now and does not read Apple Health.' },
      { title: 'Your choices', text: 'In Settings you can download all of your data, hide numbers, block people, and delete your account. Deleting removes everything for good.' },
    ]} />
  );
}
