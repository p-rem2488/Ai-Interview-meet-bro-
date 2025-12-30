import { v4 as uuidv4 } from 'uuid';
import { useRouter } from 'next/navigation'
import { useSession, signOut } from "next-auth/react"
import { useEffect, useState } from 'react';
import { Video, LogOut, Plus, Keyboard } from 'lucide-react';
import styles from '@/styles/home.module.css'

export default function Home() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [roomId, setRoomId] = useState('')

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  const createAndJoin = () => {
    const roomId = uuidv4()
    router.push(`/${roomId}`)
  }

  const joinRoom = () => {
    if (roomId) router.push(`/${roomId}`)
    else {
      alert("Please provide a valid room id")
    }
  }

  if (status === "loading") {
    return <div className={styles.loading}>Loading...</div>
  }

  if (!session) {
    return null; // Will redirect
  }

  return (
    <div className={styles.homeContainer}>
      <nav className={styles.navbar}>
        <div className={styles.logo}>
          <Video size={28} className={styles.logoIcon} />
          <span>Meet Bro</span>
        </div>
        <div className={styles.userMenu}>
          <span>{session.user.email}</span>
          <button onClick={() => signOut()} className={styles.logoutBtn}>
            <LogOut size={18} />
          </button>
        </div>
      </nav>

      <main className={styles.mainContent}>
        <div className={styles.hero}>
          <h1>A Modern video meeting platform .</h1>
          <p>an experimental platform for online meetings</p>

          <div className={styles.actions}>
            <button onClick={createAndJoin} className={styles.newMeetingBtn}>
              <Video size={20} />
              New Meeting
            </button>

            <div className={styles.inputWrapper}>
              <Keyboard className={styles.inputIcon} size={20} />
              <input
                placeholder='Enter a code or link'
                value={roomId}
                onChange={(e) => setRoomId(e?.target?.value)}
              />
              {roomId && <button onClick={joinRoom} className={styles.joinBtn}>Join</button>}
            </div>
          </div>
        </div>

        <div className={styles.imageSection}>
          {/* Placeholder for a hero image if we had one, or just a nice graphic */}
          <div className={styles.heroGraphic}>
            <div className={styles.circle1}></div>
            <div className={styles.circle2}></div>
          </div>
        </div>
      </main>
    </div>
  )
}
