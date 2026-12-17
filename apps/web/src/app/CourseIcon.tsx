import { BrainCircuit, Calculator, Database, Globe2, GraduationCap, MessagesSquare, Network, Scale, Workflow } from 'lucide-react';

const icons: Record<string, [typeof Database, string]> = {
  MIS: [Workflow, '#b34c80'], BDCC: [Database, '#5366d9'], INTB: [Globe2, '#0c9486'],
  ML2: [BrainCircuit, '#9257d3'], MANACC: [Calculator, '#db7931'],
  'MIS 2': [Workflow, '#347dc9'], COMMS: [MessagesSquare, '#d55379'],
  'ML 3': [Network, '#825bd6'], 'BUSI LAW': [Scale, '#148878'],
};

export function CourseIcon({ course, small = false }: { course: string; small?: boolean }) {
  const [Icon, color] = icons[course] ?? [GraduationCap, '#5863cb'];
  return <span className="grid shrink-0 place-items-center rounded-xl dark:brightness-125"
    style={{ color, backgroundColor: color + '18', width: small ? 32 : 44, height: small ? 32 : 44 }}>
    <Icon size={small ? 17 : 23} />
  </span>;
}
