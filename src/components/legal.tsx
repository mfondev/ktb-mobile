import { Text } from '@/components/ui/text';
import { Section } from '@/components/ui/row';
import { Screen } from '@/components/ui/screen';

/** A long text in short parts, for the privacy notice and the terms. */
export function Legal({ title, about, parts }: { title: string; about: string; parts: { title: string; text: string }[] }) {
  return (
    <Screen>
      <Section flush><Text look="hero">{title}</Text><Text shade="soft">{about}</Text></Section>
      {parts.map((part) => <Section key={part.title} title={part.title}><Text>{part.text}</Text></Section>)}
    </Screen>
  );
}
