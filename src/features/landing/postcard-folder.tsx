import { IconArrowUpRight } from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { LemonMark } from "@/components/brand"
import { POSTCARDS, postcardSrc } from "@/lib/postcards"
import styles from "./postcard-folder.module.css"

export function PostcardFolder() {
  return (
    <Link
      href="/c/italy"
      aria-label="Explore Italian summer, a sample collection"
      className={styles.scene}
    >
      <span className={styles.folder} aria-hidden="true">
        <span className={styles.back} />
        {[POSTCARDS[1], POSTCARDS[3], POSTCARDS[0]].map((card, index) => (
          <span key={card.id} className={styles.print} data-print={index}>
            <span className="relative block h-full w-full overflow-hidden">
              <Image
                alt=""
                src={postcardSrc(card.id)}
                fill
                loading="eager"
                className="scale-[1.16] object-cover"
              />
            </span>
          </span>
        ))}
        <span className={styles.pocket}>
          <span className={styles.label}>
            <span className="font-editorial italic">Italian summer</span>
            <span className="font-mono">0{POSTCARDS.length} files</span>
          </span>
          <span className={styles.sticker}>
            <LemonMark className="size-full" />
          </span>
        </span>
        <svg
          aria-hidden="true"
          className={styles.rays}
          viewBox="0 0 70 76"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M8 38q16 7 25 16M39 10q8 9 12 24M9 68l13 1" />
        </svg>
      </span>
      <span className={styles.caption}>
        Open sample collection <IconArrowUpRight className="size-4" />
      </span>
    </Link>
  )
}
