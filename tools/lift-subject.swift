// Cut a product out of its studio photo with Apple's Vision subject lifting
// (the same model as "Lift subject from background" in Photos).
// usage: swift tools/lift-subject.swift <in.png> <out.png>
// Writes a PNG with a transparent background and the subject only (no shadow, no plate).
import Foundation
import Vision
import CoreImage
import CoreImage.CIFilterBuiltins
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count == 3 else { print("usage: lift-subject <in> <out>"); exit(2) }
let inURL = URL(fileURLWithPath: args[1]), outURL = URL(fileURLWithPath: args[2])
guard let input = CIImage(contentsOf: inURL) else { print("cannot read \(args[1])"); exit(1) }

let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: input)
do { try handler.perform([request]) } catch { print("vision failed: \(error)"); exit(1) }
guard let result = request.results?.first, !result.allInstances.isEmpty else { print("no subject found"); exit(1) }

// every instance the model finds (a stack of cookies can come back as several)
let maskBuffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
let mask = CIImage(cvPixelBuffer: maskBuffer)
let blend = CIFilter.blendWithMask()
blend.inputImage = input
blend.backgroundImage = CIImage(color: .clear).cropped(to: input.extent)
blend.maskImage = mask
guard let out = blend.outputImage else { exit(1) }

let ctx = CIContext()
guard let cg = ctx.createCGImage(out, from: input.extent, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!) else { exit(1) }
guard let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.png.identifier as CFString, 1, nil) else { exit(1) }
CGImageDestinationAddImage(dest, cg, nil)
CGImageDestinationFinalize(dest)
print("ok \(args[2])")
