/** The mark takes the colour of the text around it, so it shows on paper and in the dark. */
export function LineaMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-7 shrink-0 bg-current mask-[url(/assets/linea.svg)] mask-contain mask-center mask-no-repeat"
    />
  )
}
