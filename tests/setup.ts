import { beforeEach } from "vitest";
import { clearMemoryCounters } from "@/lib/rate-limit-memory";

// Testler birbirinin istek sınırını doldurmasın.
beforeEach(clearMemoryCounters);
