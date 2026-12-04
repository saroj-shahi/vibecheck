// Renders the interface-only 16:9 shots (no text added) from the committed screenshots:
// docs/screenshots/case-overview.png (menu bar strip, CPU · deck · Agents), case-monitors.png (Memory, GPU,
// Battery, Network, Sensors), case-tools.png (menu bar strip, ⌘K palette, Nepali calendar and converter) and
// case-settings.png (Settings → Menu Bar and General, cascaded).
// Laid out on a 3840×2160 canvas (2× panels at 1:1 pixels), then saved at the chosen width.
// Run from repo root: swift scripts/render_case_study.swift [out-dir] [width]   (defaults: docs/screenshots 2000)
import AppKit

let W: CGFloat = 3840, H: CGFloat = 2160
let args = CommandLine.arguments
let outDir = args.count > 1 ? args[1] : "docs/screenshots"
let outWidth = args.count > 2 ? Int(args[2])! : 2000

func rgb(_ hex: UInt32, _ a: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255, alpha: a)
}
let black = rgb(0x080808), mint = rgb(0x3DE0B5), sky = rgb(0x36B6F2), violet = rgb(0x8B6CFF),
    mid = rgb(0xFFC542), cooked = rgb(0xFF5A5F)

func load(_ n: String) -> NSImage {
    let rep = NSImageRep(contentsOfFile: "docs/screenshots/\(n).png")!
    let img = NSImage(size: NSSize(width: rep.pixelsWide, height: rep.pixelsHigh)); img.addRepresentation(rep); return img
}
func bitmap(_ w: Int, _ h: Int) -> NSBitmapImageRep {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                               bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: w, height: h)
    return rep
}

/// Draws one shot with a top-left origin; `body` places the screenshots.
func render(_ name: String, glows: [(CGPoint, NSColor, CGFloat, CGFloat)], _ body: (CGContext) -> Void) {
    let rep = bitmap(Int(W), Int(H))
    NSGraphicsContext.saveGraphicsState()
    let gc = NSGraphicsContext(bitmapImageRep: rep)!
    gc.imageInterpolation = .high
    NSGraphicsContext.current = gc
    let ctx = gc.cgContext
    ctx.translateBy(x: 0, y: H); ctx.scaleBy(x: 1, y: -1)

    // Background: near-black, faint 80 px grid, soft brand glows, vignette (same style as the hero).
    black.setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
    ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.045).cgColor); ctx.setLineWidth(2)
    for x in stride(from: 0, through: W, by: 80) { ctx.stroke(CGRect(x: x + 1, y: 0, width: 0, height: H)) }
    for y in stride(from: 0, through: H, by: 80) { ctx.stroke(CGRect(x: 0, y: y + 1, width: W, height: 0)) }
    for (c, color, a, r) in glows {
        NSGradient(starting: color.withAlphaComponent(a), ending: color.withAlphaComponent(0))!
            .draw(fromCenter: c, radius: 0, toCenter: c, radius: r, options: [])
    }
    let center = CGPoint(x: W / 2, y: H / 2)
    NSGradient(colors: [black.withAlphaComponent(0), black.withAlphaComponent(0.85)], atLocations: [0.55, 1],
               colorSpace: .sRGB)!.draw(fromCenter: center, radius: 0, toCenter: center, radius: W * 0.62, options: [])

    body(ctx)
    NSGraphicsContext.restoreGraphicsState()

    // Save at the requested width.
    let outH = Int((CGFloat(outWidth) * H / W).rounded())
    let final: NSBitmapImageRep
    if outWidth == Int(W) { final = rep } else {
        final = bitmap(outWidth, outH)
        NSGraphicsContext.saveGraphicsState()
        let sgc = NSGraphicsContext(bitmapImageRep: final)!
        sgc.imageInterpolation = .high
        NSGraphicsContext.current = sgc
        rep.draw(in: NSRect(x: 0, y: 0, width: outWidth, height: outH))
        NSGraphicsContext.restoreGraphicsState()
    }
    let path = "\(outDir)/case-\(name).png"
    try! final.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
    print("wrote \(path)")
}

/// Draws a screenshot into `r` (top-left coordinates) with a soft drop shadow.
func place(_ ctx: CGContext, _ img: NSImage, _ r: NSRect, shadow: CGFloat = 110, clipRadius: CGFloat? = nil,
           hairline: Bool = false) {
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -40), blur: shadow, color: NSColor.black.withAlphaComponent(0.7).cgColor)
    ctx.beginTransparencyLayer(auxiliaryInfo: nil)
    ctx.saveGState()
    if let rad = clipRadius { NSBezierPath(roundedRect: r, xRadius: rad, yRadius: rad).addClip() }
    ctx.translateBy(x: r.minX, y: r.maxY); ctx.scaleBy(x: 1, y: -1)
    img.draw(in: NSRect(origin: .zero, size: r.size), from: .zero, operation: .sourceOver, fraction: 1)
    ctx.restoreGState()
    if hairline, let rad = clipRadius {
        let p = NSBezierPath(roundedRect: r.insetBy(dx: 1, dy: 1), xRadius: rad, yRadius: rad)
        p.lineWidth = 2; NSColor.white.withAlphaComponent(0.14).setStroke(); p.stroke()
    }
    ctx.endTransparencyLayer()
    ctx.restoreGState()
}
func rect(_ img: NSImage, x: CGFloat, y: CGFloat, scale: CGFloat = 1) -> NSRect {
    NSRect(x: x, y: y, width: img.size.width * scale, height: img.size.height * scale)
}

let bar = load("menubar")

// Overview: the menu bar strip, then CPU · deck · Agents with the deck under the strip.
render("overview", glows: [(CGPoint(x: W * 0.5, y: H * 0.55), mint, 0.20, W * 0.36),
                           (CGPoint(x: W * 0.18, y: H * 0.35), sky, 0.12, W * 0.26),
                           (CGPoint(x: W * 0.82, y: H * 0.65), violet, 0.16, W * 0.28)]) { ctx in
    let cpu = load("cpu"), deck = load("deck"), agents = load("agents")
    let gap: CGFloat = 130, pw = deck.size.width
    let x0 = (W - (pw * 3 + gap * 2)) / 2
    let barRect = rect(bar, x: (W - bar.size.width) / 2, y: 150)
    let deckRect = rect(deck, x: x0 + pw + gap, y: barRect.maxY + 110)
    let midY = deckRect.midY + 40
    place(ctx, bar, barRect, shadow: 60, clipRadius: 18)
    place(ctx, cpu, rect(cpu, x: x0, y: midY - cpu.size.height / 2))
    place(ctx, agents, rect(agents, x: x0 + 2 * (pw + gap), y: midY - agents.size.height / 2))
    place(ctx, deck, deckRect, shadow: 140)
}

// Monitors: three masonry columns, Memory + GPU | Battery | Network + Sensors.
render("monitors", glows: [(CGPoint(x: W * 0.5, y: H * 0.5), mint, 0.16, W * 0.34),
                           (CGPoint(x: W * 0.2, y: H * 0.3), sky, 0.14, W * 0.26),
                           (CGPoint(x: W * 0.8, y: H * 0.7), mid, 0.10, W * 0.26)]) { ctx in
    let columns = [[load("memory"), load("gpu")], [load("battery")], [load("network"), load("sensors")]]
    let gap: CGFloat = 110, vgap: CGFloat = 90, pw: CGFloat = 780
    let x0 = (W - (pw * 3 + gap * 2)) / 2
    for (i, col) in columns.enumerated() {
        let h = col.reduce(0) { $0 + $1.size.height } + vgap * CGFloat(col.count - 1)
        var y = (H - h) / 2 + (i == 1 ? 0 : 30)
        for img in col { place(ctx, img, rect(img, x: x0 + CGFloat(i) * (pw + gap), y: y)); y += img.size.height + vgap }
    }
}

// Tools: the menu bar strip, then the ⌘K palette, Nepali calendar (Devanagari) and the converter (English).
render("tools", glows: [(CGPoint(x: W * 0.5, y: H * 0.55), sky, 0.16, W * 0.34),
                        (CGPoint(x: W * 0.2, y: H * 0.6), mint, 0.12, W * 0.24),
                        (CGPoint(x: W * 0.82, y: H * 0.45), cooked, 0.10, W * 0.24)]) { ctx in
    let pal = load("palette"), cal = load("nepali-calendar"), conv = load("nepali-calendar-converter")
    let gap: CGFloat = 150
    let x0 = (W - (pal.size.width + cal.size.width + conv.size.width + gap * 2)) / 2
    let barRect = rect(bar, x: (W - bar.size.width) / 2, y: 210)
    let midY = barRect.maxY + 140 + cal.size.height / 2
    place(ctx, bar, barRect, shadow: 60, clipRadius: 18)
    place(ctx, pal, rect(pal, x: x0, y: midY - pal.size.height / 2))
    place(ctx, cal, rect(cal, x: x0 + pal.size.width + gap, y: midY - cal.size.height / 2))
    place(ctx, conv, rect(conv, x: x0 + pal.size.width + cal.size.width + gap * 2, y: midY - conv.size.height / 2))
}

// Settings: Menu Bar behind, General in front. The settings screenshots are 1× captures, so they're scaled 1.7×.
render("settings", glows: [(CGPoint(x: W * 0.55, y: H * 0.5), violet, 0.18, W * 0.36),
                           (CGPoint(x: W * 0.25, y: H * 0.35), sky, 0.14, W * 0.26),
                           (CGPoint(x: W * 0.8, y: H * 0.75), mint, 0.10, W * 0.22)]) { ctx in
    let back = load("settings-menubar"), front = load("settings-general")
    let s: CGFloat = 1.7, offX: CGFloat = 420, offY: CGFloat = 300
    let x0 = (W - (front.size.width * s + offX)) / 2, y0 = (H - (front.size.height * s + offY)) / 2
    place(ctx, back, rect(back, x: x0, y: y0, scale: s), shadow: 120, clipRadius: 26, hairline: true)
    place(ctx, front, rect(front, x: x0 + offX, y: y0 + offY, scale: s), shadow: 160, clipRadius: 26, hairline: true)
}
