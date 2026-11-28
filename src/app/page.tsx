import { permanentRedirect } from "next/navigation";

/** "/" → "/shopping" (หน้าแรกจริงของเว็บอยู่ใต้ /shopping) */
export default function RootPage(): never {
  permanentRedirect("/shopping");
}
