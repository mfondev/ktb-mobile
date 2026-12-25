import { Legal } from '@/components/legal';

export default function Terms() {
  return (
    <Legal title="The short rules" about="By using KTB you agree to these." parts={[
      { title: 'You are 18 or older', text: 'KTB is for adults.' },
      { title: 'KTB is not a doctor', text: 'KTB helps you to write down and share your training. It gives no medical advice. If something hurts, stop, and ask a professional if it does not get better.' },
      { title: 'Estimates are estimates', text: 'Calories and grams from a photo or a description can be wrong. Check them before you rely on them.' },
      { title: 'Be good to each other', text: 'Do not threaten, harass or send sexual content to anyone. Only send photos of yourself or photos that you may share. You can block and report people.' },
      { title: 'Your account', text: 'Your login code is only for you. You can delete your account at any time in Settings.' },
    ]} />
  );
}
