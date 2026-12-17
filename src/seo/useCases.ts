import { SITE_FACTS } from "@/config/siteFacts";

export type RemoveBgUseCaseSlug =
  | "white-background"
  | "product-photos"
  | "passport-photo"
  | "profile-photos"
  | "logo"
  | "signature"
  | "hair";

export interface RemoveBgUseCase {
  slug: RemoveBgUseCaseSlug;
  path: `/remove-background/${RemoveBgUseCaseSlug}`;
  anchorLabel: string;
  shortLabel: string;
  title: string;
  metaDescription: string;
  h1: string;
  intro: string;
  /** Optional honest scope note (e.g. no official passport/marketplace certification) */
  scopeNote?: string;
  /** Real visual showcase asset from our own repository */
  demoType: "portrait-before-after" | "single-asset";
  demoImageSrc?: string;
  demoImageAlt: string;
  demoCaption: string;
  steps: Array<{ title: string; text: string }>;
  tips: Array<{ heading: string; text: string }>;
  companionTools: Array<{ slug: string; anchor: string; reason: string }>;
  faq: Array<{ q: string; a: string }>;
}

export const REMOVE_BG_USE_CASES: Record<RemoveBgUseCaseSlug, RemoveBgUseCase> = {
  "white-background": {
    slug: "white-background",
    path: "/remove-background/white-background",
    anchorLabel: "Remove white background or add solid white backdrop",
    shortLabel: "White Background",
    title: "Remove White Background From Image Free Online | bg.tools",
    metaDescription:
      "Remove a white background from a PNG, JPG, or WebP image to make it transparent, or swap a busy backdrop for clean solid white on bg.tools.",
    h1: "Remove White Background From Image",
    intro:
      `Whether you need to strip a flat white box behind a graphic so it sits cleanly over colored slides, or replace a cluttered room with a uniform #FFFFFF white backdrop, bg.tools handles both directions inside one workspace. Upload PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, inspect edges on a checkerboard, and export at your original resolution with zero watermarks.`,
    demoType: "portrait-before-after",
    demoImageAlt: "Portrait subject before and after background removal on bg.tools",
    demoCaption: "Real bg.tools sample: original portrait compared against the isolated cutout ready for transparency or solid white.",
    steps: [
      {
        title: "Upload Your Image to Remove Background",
        text: `Open Remove Background and drop a PNG, JPG, or WebP file up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}.`,
      },
      {
        title: "Strip White or Busy Backdrops Automatically",
        text: "Neural matting isolates the foreground subject in temporary server memory (RAM) and removes the surrounding white or cluttered background cleanly.",
      },
      {
        title: "Keep Transparent or Apply Solid #FFFFFF White",
        text: "Leave the canvas transparent for PNG overlays, or select solid white in the backdrop controls—using the Cutout Brush Editor if light edges need restoring.",
      },
      {
        title: "Export at Full Original Resolution",
        text: "Download your transparent PNG or white-backdrop image with zero watermarks; your upload is discarded from server memory immediately.",
      },
    ],
    tips: [
      {
        heading: "Watch white subjects on white tables",
        text: "When a white mug, shirt, or ceramic jar sits against a bright white backdrop, open the Cutout Brush Editor and use the Restore brush to paint back any faint highlights along the rim.",
      },
      {
        heading: "Export PNG for transparency, JPG for white-only uploads",
        text: "Keep the file as PNG whenever you want true transparency. If a form or storefront strictly requires .jpg with a white background, run the output through Convert to JPG afterward.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Open the main neural cutout workspace directly." },
      { slug: "convert-to-jpg", anchor: "Convert to JPG Online", reason: "Flatten transparent PNG cutouts onto solid white #FFFFFF JPEG." },
      { slug: "square-your-image", anchor: "Make Image Square", reason: "Pad isolated subjects onto uniform 1:1 white squares." },
    ],
    faq: [
      {
        q: "Can I both remove a white background AND add a clean white background?",
        a: "Yes. Running your image through Remove Background outputs a transparent PNG by default, and you can switch the backdrop selector to solid white (#FFFFFF) before downloading.",
      },
      {
        q: "Why did a bright white object lose part of its edge?",
        a: "Low contrast between a white object and a white wall can make automatic segmentation uncertain. Click Cutout Brush Editor and brush along the missing contour with Restore enabled.",
      },
      {
        q: "What file size and resolution limits apply?",
        a: `Upload PNG, JPG, or WebP files up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day and signed-in accounts get ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens, watermark-free.`,
      },
      {
        q: "Are my uploaded photos stored after processing?",
        a: "No. Images upload over HTTPS, process strictly in volatile server memory (RAM), and are discarded immediately after returning your download.",
      },
    ],
  },

  "product-photos": {
    slug: "product-photos",
    path: "/remove-background/product-photos",
    anchorLabel: "Product photo background remover workflow",
    shortLabel: "Product Photos",
    title: "Product Photo Background Remover — Clean Cutouts | bg.tools",
    metaDescription:
      "Remove distracting backgrounds from e-commerce product photos and export transparent PNGs or solid-color backdrops at original resolution on bg.tools.",
    h1: "Product Photo Background Remover",
    intro:
      `Clean product cutouts make bottles, shoes, apparel, and electronics stand out across online stores and catalogs without booking a studio sweep. Upload PNG, JPG, or WebP product shots up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel} in Remove Background, refine glossy reflections or inner straps with the Cutout Brush Editor, and download full-resolution PNGs with zero watermarks.`,
    scopeNote:
      "Scope note: bg.tools handles the background removal and optional solid-color backdrop step. It does not certify or enforce marketplace-specific rules (such as Amazon, Shopify, or Flipkart fill-ratio, margin, or DPI policies)—always review your target store's image guidelines before uploading.",
    demoType: "single-asset",
    demoImageSrc: "/images/showcase/square-image.webp",
    demoImageAlt: "Product photography sample prepared for clean background isolation and framing",
    demoCaption: "Real bg.tools workspace showcase: preparing product shots for clean framing and catalog consistency.",
    steps: [
      {
        title: "Shoot With Clear Subject-to-Backdrop Contrast",
        text: "Place light packaging or silver bottles against a matte mid-grey surface rather than a blown-out white table so automatic edges stay crisp.",
      },
      {
        title: "Isolate the Product in Remove Background",
        text: `Upload one product image at a time (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) to strip tabletop clutter in temporary server RAM.`,
      },
      {
        title: "Inspect Handles, Glass & Shadows at Zoom",
        text: "Use the Cutout Brush Editor to erase trapped background gaps inside bag straps or bottle handles, or restore glossy rims.",
      },
      {
        title: "Download Transparent PNG or Resize for Your Store",
        text: "Save at your original resolution with zero watermarks, then optionally frame or compress in Square Your Image, Resize Image, or Compress Image.",
      },
    ],
    tips: [
      {
        heading: "Keep reflective bottles crisp",
        text: "Glossy glass and chrome pick up colored room reflections. Shooting between two neutral white cards keeps edges cleaner during neural matting.",
      },
      {
        heading: "Standardize catalog grids locally afterward",
        text: "After removing the background, run finished cutouts through Square Your Image (1:1 white padding) or Compress Image (target KB) right in your browser.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Start isolating your product photo now." },
      { slug: "square-your-image", anchor: "Make Image Square", reason: "Pad product cutouts onto uniform 1:1 white frames." },
      { slug: "compress-image", anchor: "Compress Image Online", reason: "Trim product photo KB weight for fast mobile storefronts." },
    ],
    faq: [
      {
        q: "Does bg.tools downscale product photos on the free tier?",
        a: `No. Both free and paid users export at the original uploaded pixel dimensions up to ${SITE_FACTS.maxResolutionLabel} and ${SITE_FACTS.maxFileSizeLabel}, with zero watermarks.`,
      },
      {
        q: "Can I process multiple product photos in one click?",
        a: "The web Background Remover processes one image per job so you can inspect and brush-refine each cutout. For automated catalog pipelines, see our REST API at /api.",
      },
      {
        q: "Does this tool guarantee Amazon or marketplace image approval?",
        a: "No. bg.tools performs background removal and solid-color backdrop replacement only. Always check your marketplace's exact pixel, margin, and compression guidelines before publishing.",
      },
      {
        q: "What happens to unreleased product photos after download?",
        a: "Uploads travel over HTTPS into volatile server memory (RAM) and are discarded immediately after returning your cutout—never archived or used for AI training.",
      },
    ],
  },

  "passport-photo": {
    slug: "passport-photo",
    path: "/remove-background/passport-photo",
    anchorLabel: "Passport & ID photo background cleanup",
    shortLabel: "Passport Photo",
    title: "Passport Photo Background Remover Online Free | bg.tools",
    metaDescription:
      "Remove busy walls or shadows behind a headshot and place a clean solid light or white background online with bg.tools—free daily credits.",
    h1: "Passport & ID Photo Background Remover",
    intro:
      `If you took a clear, well-lit headshot at home against a cluttered wall, you can clean up the background in seconds using Remove Background on bg.tools. Isolate your head and shoulders up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, switch the backdrop to solid white or light grey, inspect hair and ear contours with the Cutout Brush Editor, and download a watermark-free PNG.`,
    scopeNote:
      "Important notice: bg.tools removes and replaces the photo background only. It does NOT automatically crop to official passport/visa biometric dimensions, head-height ratios, or DPI print sheets, and does NOT guarantee government or embassy acceptance. Some passport agencies disallow digitally edited backgrounds—verify your official country guidelines before submitting.",
    demoType: "single-asset",
    demoImageSrc: "/images/showcase/crop-image.webp",
    demoImageAlt: "Portrait headshot prepared for clean background replacement and framing",
    demoCaption: "Real bg.tools workspace showcase: clean headshot framing after removing a distracting background.",
    steps: [
      {
        title: "Start With an Evenly Lit, Front-Facing Headshot",
        text: "Stand facing natural daylight with no heavy shadows across your face, glasses glare, or busy patterns behind your hair.",
      },
      {
        title: "Remove the Busy Wall in Remove Background",
        text: `Upload your PNG, JPG, or WebP headshot (up to ${SITE_FACTS.maxFileSizeLabel}) to strip away room clutter in temporary server RAM.`,
      },
      {
        title: "Switch Backdrop to Solid White or Neutral Color",
        text: "Pick a plain white or light neutral backdrop in the workspace and verify ear edges, glasses frames, and stray hair with the Cutout Brush Editor.",
      },
      {
        title: "Crop & Resize Separately to Your Required Spec",
        text: "Download your clean cutout with zero watermarks, then use Crop Image and Resize Image locally if you need specific pixel dimensions for an ID badge or portal.",
      },
    ],
    tips: [
      {
        heading: "Check official rules on edited backgrounds",
        text: "Corporate badges, student IDs, and HR portals generally accept clean white-background replacements, whereas strict national passport agencies often require an unedited plain wall photo.",
      },
      {
        heading: "Meet strict KB ceilings afterward",
        text: "If an online application portal caps uploads at 50 KB or 100 KB, run your finished image through Compress Image in Target Size mode locally.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Clean up the background behind your headshot." },
      { slug: "crop-image", anchor: "Crop Image Online", reason: "Frame 1:1 or custom ratios locally in your browser." },
      { slug: "compress-image", anchor: "Compress Image Online", reason: "Hit strict portal KB limits (50 KB, 100 KB, 200 KB)." },
    ],
    faq: [
      {
        q: "Does bg.tools automatically format official 2×2 inch or 35×45 mm passport photos?",
        a: "No. Remove Background handles background removal and solid-color backdrop replacement only. Use Crop Image and Resize Image afterward for custom framing, and always check your official agency's biometric rules.",
      },
      {
        q: "Will a digitally replaced white background be accepted for every passport or visa?",
        a: "Not always. Some government agencies prohibit any digital background editing. Always verify your country's official passport or visa rules before submitting.",
      },
      {
        q: "Are my personal ID headshots saved on bg.tools servers?",
        a: "No. Images upload over HTTPS into temporary server memory (RAM) and are discarded immediately after returning your download—never archived or used to train AI models.",
      },
      {
        q: "Is it free to clean a headshot background?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  "profile-photos": {
    slug: "profile-photos",
    path: "/remove-background/profile-photos",
    anchorLabel: "Profile photo & LinkedIn headshot background remover",
    shortLabel: "Profile Photos",
    title: "Profile Photo Background Remover for LinkedIn | bg.tools",
    metaDescription:
      "Replace messy home-office or outdoor backdrops behind LinkedIn, Slack, and team directory headshots with clean studio tones on bg.tools.",
    h1: "Profile Photo & Headshot Background Remover",
    intro:
      `An ordinary laptop snapshot or conference candid can double as a polished LinkedIn avatar, Slack icon, speaker bio, or company directory headshot once distracting shelves and crowds disappear. Load your portrait (PNG, JPG, or WebP up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) into Remove Background to separate shoulders, hair, and eyeglasses cleanly, then swap in a cohesive brand hue, muted slate, or warm neutral backdrop.`,
    scopeNote:
      "Scope note: Remove Background isolates your portrait and replaces the backdrop color only. It does not auto-format platform-specific avatar crops or file-size presets for LinkedIn, Instagram, or X—use Crop Image, Square Your Image, or Resize Image separately if your profile slot requires custom framing.",
    demoType: "single-asset",
    demoImageSrc: "/images/showcase/square-image.webp",
    demoImageAlt: "Square profile avatar showcase prepared for social and team directory pages on bg.tools",
    demoCaption: "Real bg.tools square avatar showcase: consistent studio framing across LinkedIn, Slack, and team bio grids.",
    steps: [
      {
        title: "Choose a Casual Portrait With Clear Facial Lighting",
        text: "Pick a friendly, front-lit photo from your office, balcony, or event—even if bookshelves, monitors, or passersby clutter the scene behind you.",
      },
      {
        title: "Separate Shoulders, Glasses & Hair Automatically",
        text: `Drop your PNG, JPG, or WebP portrait (up to ${SITE_FACTS.maxFileSizeLabel}) into Remove Background so neural matting isolates your silhouette inside temporary server RAM.`,
      },
      {
        title: "Pick a Subtle Studio Tone or Matching Brand Hue",
        text: "Swap the busy room for soft warm off-white, cool slate grey, or your company's exact accent color so every teammate's bio card shares one cohesive backdrop.",
      },
      {
        title: "Export Your Clean Avatar PNG",
        text: "Download the finished portrait at its original pixel resolution with zero watermarks—ready to upload to LinkedIn, GitHub, Slack, or your About page.",
      },
    ],
    tips: [
      {
        heading: "Favor soft neutral backdrops over stark pure white",
        text: "Unlike rigid government ID photos, LinkedIn avatars and company team grids look far warmer against muted grey, light beige, or soft brand tints than blinding #FFFFFF.",
      },
      {
        heading: "Check thin eyeglass rims before saving",
        text: "Metallic frames catching bright window glare can blend slightly into pale walls—zoom in with the Cutout Brush Editor to restore frame edges cleanly.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Clean up your LinkedIn or team headshot backdrop now." },
      { slug: "square-your-image", anchor: "Make Image Square", reason: "Pad your portrait into a centered square frame for circular avatar masks." },
      { slug: "crop-image", anchor: "Crop Image Online", reason: "Tighten head-and-shoulders framing locally in your browser." },
    ],
    faq: [
      {
        q: "How is a profile photo workflow different from a passport photo?",
        a: "Profile photos for LinkedIn, Slack, GitHub, and company team pages allow relaxed expressions, natural clothing, and soft studio or brand-colored backdrops—whereas official passport photos follow strict government biometric rules.",
      },
      {
        q: "Can my whole remote team match the same background color for our About page?",
        a: "Yes. Each teammate can strip their home-office background and pick the exact same solid hex color or export a transparent PNG to drop onto a shared company template.",
      },
      {
        q: "Does Remove Background automatically resize my avatar for LinkedIn or Instagram?",
        a: "No. Remove Background handles subject cutout and background color replacement at your original resolution. Pair it with Crop Image or Resize Image locally if you want specific custom pixel dimensions.",
      },
      {
        q: "Are personal headshots kept on bg.tools servers?",
        a: "No. Portraits upload over HTTPS into volatile server RAM and are discarded right after returning your PNG—never stored or used for AI model training.",
      },
    ],
  },

  logo: {
    slug: "logo",
    path: "/remove-background/logo",
    anchorLabel: "Remove background from logo (transparent PNG)",
    shortLabel: "Logo Cutouts",
    title: "Remove Background From Logo — Transparent PNG | bg.tools",
    metaDescription:
      "Strip solid white or colored boxes behind PNG, JPG, or WebP logos to export a clean transparent PNG at full resolution on bg.tools.",
    h1: "Remove Background From Logo",
    intro:
      `Nothing ruins a dark website header, pitch deck, or t-shirt mockup faster than a clunky white square stuck behind your company mark. Upload your PNG, JPG, or WebP logo (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) into Remove Background to strip solid backdrops, clean inner letter counters with the Cutout Brush Editor, and download a crisp transparent PNG with zero watermarks.`,
    demoType: "single-asset",
    demoImageSrc: "/brand/upanishad-logo.png",
    demoImageAlt: "Clean transparent logo mark sample from bg.tools",
    demoCaption: "Real bg.tools brand asset: clean transparent PNG mark ready to sit over light or dark headers.",
    steps: [
      {
        title: "Upload Your High-Resolution Logo File",
        text: `Drop your PNG, JPG, or WebP logo (up to ${SITE_FACTS.maxFileSizeLabel}) into Remove Background. Higher-resolution inputs keep crisp lettering edges.`,
      },
      {
        title: "Remove the Solid Box Automatically",
        text: "Neural segmentation separates the mark and typography from its surrounding solid backdrop in temporary server RAM.",
      },
      {
        title: "Clean Inner Letter Loops (O, A, P, B)",
        text: "Zoom in on the transparency checkerboard and open the Cutout Brush Editor to erase any leftover background inside closed letters or tight icon gaps.",
      },
      {
        title: "Download Transparent PNG",
        text: "Export your transparent PNG at original pixel dimensions with zero watermarks, ready for websites, Canva, Figma, or slide decks.",
      },
    ],
    tips: [
      {
        heading: "Keep PNG format to preserve transparency",
        text: "Always save and upload the logo as PNG (or convert to WebP) rather than JPG—JPEG discards transparency and turns transparent areas solid.",
      },
      {
        heading: "Upscale tiny legacy logos first",
        text: "If your only copy of an old company logo is a blurry 300 px thumbnail, run it through AI Image Upscaler (2× or 4×) locally before removing the background.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Strip the solid background behind your logo now." },
      { slug: "upscale-image", anchor: "AI Image Upscaler Online", reason: "Enlarge small legacy logos 2x or 4x in your browser." },
      { slug: "watermark-image", anchor: "Add Watermark to Image", reason: "Stamp your transparent PNG logo onto photos in batch." },
    ],
    faq: [
      {
        q: "Will Remove Background clear the inside of letters like O, A, and D?",
        a: "Usually yes, and if any tight enclosed space retains a small sliver of background color, click Cutout Brush Editor and tap it cleanly with the Erase brush before downloading.",
      },
      {
        q: "Does this convert my logo into a vector SVG?",
        a: "No. Remove Background exports a full-resolution transparent raster PNG (up to 6000×6000 px), not an editable vector SVG.",
      },
      {
        q: "Can I use my transparent PNG logo as a watermark on photos?",
        a: "Yes. After downloading your transparent PNG logo, open Add Watermark to Image and upload it in Logo Image mode to brand single photos or multi-image batches locally.",
      },
      {
        q: "Is removing a logo background free?",
        a: `Yes. Guests get ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  signature: {
    slug: "signature",
    path: "/remove-background/signature",
    anchorLabel: "Remove background from handwritten signature",
    shortLabel: "Signatures",
    title: "Signature Background Remover — Transparent PNG | bg.tools",
    metaDescription:
      "Remove paper background and shadows from a photographed handwritten signature to export a transparent PNG ready for PDFs and docs on bg.tools.",
    h1: "Remove Background From Signature",
    intro:
      `Signing contracts digitally looks far cleaner when your handwritten signature floats naturally on the signature line instead of sitting inside a grey phone-photo rectangle. Photograph dark ink on blank white paper, upload the PNG, JPG, or WebP photo (up to ${SITE_FACTS.maxFileSizeLabel}) into Remove Background, refine any faint paper smudges with the Cutout Brush Editor, and download a transparent PNG ready for Sign PDF or Word.`,
    demoType: "single-asset",
    demoImageSrc: "/images/showcase/photo-editor.webp",
    demoImageAlt: "Clean document and visual cleanup preview on bg.tools",
    demoCaption: "Pair transparent signature cutouts directly with our browser-side Sign PDF tool.",
    steps: [
      {
        title: "Sign With Dark Pen on Plain White Paper",
        text: "Use a dark black or dark blue ink pen on unlined white paper in even light so ink strokes have strong contrast against the paper.",
      },
      {
        title: "Crop Tightly & Strip Paper Background",
        text: `Optional: trim wide margins in Crop Image first, then upload to Remove Background (up to ${SITE_FACTS.maxFileSizeLabel}) to isolate the ink strokes.`,
      },
      {
        title: "Inspect Fine Loops With Cutout Brush Editor",
        text: "Check thin pen tails and loops on the transparency checkerboard; use Restore if a light stroke faded or Erase to clear paper shadow specks.",
      },
      {
        title: "Download Transparent PNG & Place on PDFs",
        text: "Save your watermark-free transparent signature PNG and drop it directly into Sign PDF (Upload Signature mode) or Microsoft Word.",
      },
    ],
    tips: [
      {
        heading: "Boost contrast before cutting faint pencil or pale blue ink",
        text: "If your signature photo looks dim or grey, open Photo Editor locally to raise Contrast and Whites first so ink pops sharply against the paper.",
      },
      {
        heading: "Sign PDFs without uploading your contract",
        text: "Once your signature is a transparent PNG, Sign PDF runs 100% inside your browser tab so sensitive agreements never leave your device.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Strip the paper background behind your ink signature." },
      { slug: "sign-pdf", anchor: "Sign PDF Online", reason: "Upload and place your transparent signature PNG onto PDFs locally." },
      { slug: "crop-image", anchor: "Crop Image Online", reason: "Trim excess blank paper before removing the background." },
    ],
    faq: [
      {
        q: "How do I get the sharpest transparent signature from a phone photo?",
        a: "Sign with bold black or dark blue ink on unlined white paper under bright, even lighting with no phone shadow falling across the page, and crop tightly around the signature.",
      },
      {
        q: "Can I place my transparent signature PNG directly onto a PDF on bg.tools?",
        a: "Yes. Open our Sign PDF tool, switch to Upload signature mode, select your transparent PNG, position it on the page, and save locally in your browser.",
      },
      {
        q: "Are my signature photos kept on bg.tools servers?",
        a: "No. Images sent to Remove Background process strictly in volatile server memory (RAM) over HTTPS and are discarded immediately after your PNG downloads.",
      },
      {
        q: "Is signature background removal free?",
        a: `Yes. Guests receive ${SITE_FACTS.guestFreeUsesPerDay} free uses/day without signing in, and free signed-in accounts receive ${SITE_FACTS.signedInDailyBronzeTokens} daily Bronze Tokens with zero watermarks.`,
      },
    ],
  },

  hair: {
    slug: "hair",
    path: "/remove-background/hair",
    anchorLabel: "Remove background with curly hair & fine edges",
    shortLabel: "Hair & Fine Edges",
    title: "Remove Background With Hair & Fine Edges Online | bg.tools",
    metaDescription:
      "Preserve curly hair, wispy strands, and pet fur with soft alpha matting and Cutout Brush refinement in bg.tools—export full-resolution PNGs.",
    h1: "Remove Background With Hair & Fine Edges",
    intro:
      `Hard binary scissors make portraits look pasted-on the moment curly hair, windblown strands, or pet fur cross a busy background. bg.tools uses soft alpha matting to compute partial transparency along fine strands—upload PNG, JPG, or WebP portraits up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}, compare hair edges against light and dark backdrops, refine stray areas in the Cutout Brush Editor, and download a full-resolution transparent PNG.`,
    demoType: "portrait-before-after",
    demoImageAlt: "Portrait hair before and after soft alpha matting background removal on bg.tools",
    demoCaption: "Real bg.tools portrait matting sample: keeping natural hair contour softness instead of jagged binary cuts.",
    steps: [
      {
        title: "Upload Your Highest-Resolution Portrait",
        text: `Drop your original PNG, JPG, or WebP portrait (up to ${SITE_FACTS.maxFileSizeLabel} and ${SITE_FACTS.maxResolutionLabel}) into Remove Background so fine strands have clear pixel detail.`,
      },
      {
        title: "Run Soft Alpha Edge Matting",
        text: "Neural segmentation builds a smooth alpha matte around curls, flyaways, fur, and semi-transparent edges in temporary server memory (RAM).",
      },
      {
        title: "Inspect Strands & Fine-Tune With Cutout Brush",
        text: "Check edges over both checkerboard and colored backdrops. Use Restore to bring back delicate wisps or Erase to clear background patches trapped between curls.",
      },
      {
        title: "Download Full-Resolution Transparent PNG",
        text: "Export your portrait at its original uploaded pixel dimensions with zero watermarks—ready for YouTube thumbnails, team pages, or LinkedIn headshots.",
      },
    ],
    tips: [
      {
        heading: "Avoid matching hair color to background color",
        text: "Dark hair photographed against dark foliage or shadow has minimal edge contrast. Even slight separation—like a lighter wall or subtle rim light—dramatically improves strand preservation.",
      },
      {
        heading: "Test against your target destination color",
        text: "Before exporting, preview your portrait over a backdrop close to your final design color so any subtle color fringe is easy to spot and clean.",
      },
    ],
    companionTools: [
      { slug: "remove-background", anchor: "Remove Background from Image", reason: "Run neural edge matting on your portrait now." },
      { slug: "photo-editor", anchor: "Online Photo Editor", reason: "Color-grade and retouch your isolated portrait locally." },
      { slug: "blur-face", anchor: "Blur Face in Photo", reason: "Anonymize bystanders in group photos." },
    ],
    faq: [
      {
        q: "How does bg.tools keep curly hair and pet fur from looking jagged?",
        a: "Instead of cutting pixels strictly on or off, neural matting computes smooth partial-transparency alpha values along hair strands and fur edges so portraits blend naturally onto new backdrops.",
      },
      {
        q: "What if thin strands disappear against a complex background?",
        a: "Open the built-in Cutout Brush Editor after the automatic pass finishes, zoom into the hairline, and paint missing wisps back with the Restore brush.",
      },
      {
        q: "Does portrait matting compress or downscale my image?",
        a: `No. Exports download at your original uploaded resolution up to ${SITE_FACTS.maxResolutionLabel} and ${SITE_FACTS.maxFileSizeLabel} with zero watermarks.`,
      },
      {
        q: "Are my portraits saved or used for AI training?",
        a: "No. Portrait uploads travel over HTTPS into temporary server memory (RAM), are discarded immediately after returning your transparent PNG, and are never saved or used for AI training.",
      },
    ],
  },
};

export const REMOVE_BG_USE_CASE_LIST: RemoveBgUseCase[] = [
  REMOVE_BG_USE_CASES["white-background"],
  REMOVE_BG_USE_CASES["product-photos"],
  REMOVE_BG_USE_CASES["passport-photo"],
  REMOVE_BG_USE_CASES["profile-photos"],
  REMOVE_BG_USE_CASES["logo"],
  REMOVE_BG_USE_CASES["signature"],
  REMOVE_BG_USE_CASES["hair"],
];
