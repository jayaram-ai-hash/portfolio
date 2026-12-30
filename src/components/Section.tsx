import {motion} from 'motion/react';
import type {ReactNode} from 'react';
export default function Section({id, title, children}: {id: string; title: string; children: ReactNode}) {
  return <motion.section id={id} initial={{opacity: 0, y: 32}} whileInView={{opacity: 1, y: 0}} viewport={{once: true, amount: 0.05}} transition={{duration: .7}}>
    <h2>{title}</h2>{children}</motion.section>;
}
