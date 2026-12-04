import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import BPReading from "@/models/BPReading";
import type { BPReadingType } from "@/lib/mongodb";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    if (global.isMongoOffline) {
      const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "30");
      const readings = [...global.inMemoryDb.bpReadings]
        .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
        .slice(0, limit);
      return NextResponse.json(readings);
    }
    const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "30");
    const readings = await BPReading.find().sort({ measuredAt: -1 }).limit(limit);
    return NextResponse.json(readings);
  } catch (err) {
    console.warn("BP GET error, falling back:", err);
    const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "30");
    const readings = [...global.inMemoryDb.bpReadings]
      .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
      .slice(0, limit);
    return NextResponse.json(readings);
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, any> = {};
  try {
    body = await req.json();
    const hasBp = Number(body.systolic) > 0 && Number(body.diastolic) > 0;
    const hasOximeter = Number(body.spo2) >= 50 && Number(body.spo2) <= 100;
    const hasPulse = Number(body.pulse) > 0;
    if (!hasBp && !hasOximeter && !hasPulse) return NextResponse.json({ error: "At least one valid vital is required." }, { status: 400 });
    if ((body.systolic && !body.diastolic) || (!body.systolic && body.diastolic)) return NextResponse.json({ error: "Both systolic and diastolic are required together." }, { status: 400 });
    await connectDB();
    if (global.isMongoOffline) {
      const now = new Date();
      const reading: BPReadingType = {
        _id: "bp-" + Date.now(),
        // BP values are zero when this record contains only oximeter data.
        // SpO₂ and pulse can be saved without requiring a BP measurement.
        systolic: body.systolic == null || body.systolic === "" ? 0 : Number(body.systolic),
        diastolic: body.diastolic == null || body.diastolic === "" ? 0 : Number(body.diastolic),
        pulse: body.pulse == null || body.pulse === "" ? undefined : Number(body.pulse),
        spo2: body.spo2 == null || body.spo2 === "" ? null : Number(body.spo2),
        note: typeof body.note === "string" ? body.note : "",
        measuredAt: body.measuredAt ? new Date(body.measuredAt) : now,
        createdAt: now,
      };
      global.inMemoryDb.bpReadings.unshift(reading);
      return NextResponse.json(reading, { status: 201 });
    }
    const reading = await BPReading.create(body);
    return NextResponse.json(reading, { status: 201 });
  } catch (err) {
    console.warn("BP POST error, falling back:", err);
    const now = new Date();
    const reading: BPReadingType = {
      _id: "bp-" + Date.now(),
      systolic: body.systolic == null || body.systolic === "" ? 0 : Number(body.systolic),
      diastolic: body.diastolic == null || body.diastolic === "" ? 0 : Number(body.diastolic),
      pulse: body.pulse == null || body.pulse === "" ? undefined : Number(body.pulse),
      spo2: body.spo2 == null || body.spo2 === "" ? null : Number(body.spo2),
      note: typeof body.note === "string" ? body.note : "",
      measuredAt: body.measuredAt ? new Date(body.measuredAt) : now,
      createdAt: now,
    };
    global.inMemoryDb.bpReadings.unshift(reading);
    return NextResponse.json(reading, { status: 201 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json();
    await connectDB();
    if (global.isMongoOffline) {
      global.inMemoryDb.bpReadings = global.inMemoryDb.bpReadings.filter(
        (r) => r._id !== id
      );
      return NextResponse.json({ success: true });
    }
    await BPReading.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.warn("BP DELETE error, falling back:", err);
    return NextResponse.json({ success: true });
  }
}
