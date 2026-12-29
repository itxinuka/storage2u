import Image from "next/image"
import { ArrowRight } from "lucide-react"

import { BlogLetter } from "@/components/blog-letter"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"
import { PageBand } from "@/components/page-band"
import { Button } from "@/components/ui/button"
import { siteContent } from "@/lib/site-content"

const CAT_PHOTO: Record<string, string> = {
  "Moving out": "hall",
  "Campus life": "pick",
  "Big items": "aisle",
}

function photoFor(post: (typeof siteContent.blog)[number]) {
  return CAT_PHOTO[post.cat] ?? (post.tone === "lime" ? "four-medium" : "two-large")
}

export default function BlogPage() {
  const feature =
    siteContent.blog.find((post) => "feature" in post && post.feature) ??
    siteContent.blog[0]
  const posts = siteContent.blog.filter((post) => post.id !== feature.id)

  return (
    <>
      <Navbar />
      <main>
        <PageBand
          title="Move-out tips, minus the stress"
          photo="/design/img/stack-half.webp"
          photoWidth={470}
          photoHeight={338}
        >
          Packing hacks, move-in guides, and the occasional behind-the-scenes
          from the warehouse — written for students, by people who haul boxes
          for a living.
        </PageBand>
        <section className="sec">
          <div className="wrap">
            <article className="feature">
              <div className="feature-copy">
                <p className="meta">
                  Featured. {feature.cat}, {feature.read} read
                </p>
                <h2>{feature.title}</h2>
                <p>{feature.excerpt}</p>
                <Button>
                  Read the guide
                  <ArrowRight size={18} />
                </Button>
              </div>
              <div className="feature-art">
                <Image
                  className="photo"
                  src="/design/img/stack-few.webp"
                  alt=""
                  width={480}
                  height={340}
                  sizes="(max-width: 900px) 100vw, 520px"
                />
              </div>
            </article>
            <div className="posts">
              {posts.map((post) => {
                const photo = photoFor(post)
                const cut = /medium|large/.test(photo)
                return (
                  <article className="post" key={post.id}>
                    <div className={`post-art ${post.tone}`}>
                      <Image
                        className={`photo${cut ? " is-cut" : ""}`}
                        src={`/design/img/${photo}.webp`}
                        alt=""
                        width={640}
                        height={360}
                        sizes="(max-width: 900px) 100vw, 420px"
                      />
                    </div>
                    <p className="meta">
                      {post.cat}, {post.read} read
                    </p>
                    <h2>{post.title}</h2>
                    <p>{post.excerpt}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
        <section className="closing">
          <div className="wrap letter">
            <div>
              <h2>Storage tips in your inbox</h2>
              <p>
                One short email a month — move-out reminders, packing tricks,
                and student deals. No spam, unsubscribe anytime.
              </p>
            </div>
            <BlogLetter />
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
