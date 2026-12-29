import Image from "next/image"

export function PageBand({
  title,
  children,
  photo,
  photoWidth,
  photoHeight,
}: {
  title: string
  children: React.ReactNode
  photo: string
  photoWidth: number
  photoHeight: number
}) {
  return (
    <section className="band">
      <div className="wrap band-in">
        <div className="band-copy">
          <h1>{title}</h1>
          <p>{children}</p>
        </div>
        <div className="band-art">
          <Image
            className="photo"
            src={photo}
            alt=""
            width={photoWidth}
            height={photoHeight}
            sizes="(max-width: 900px) 340px, 470px"
            priority
          />
        </div>
      </div>
    </section>
  )
}
