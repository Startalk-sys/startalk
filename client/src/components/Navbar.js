'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useNotifications } from '@/context/NotificationsContext';
import { useSocket } from '@/context/SocketContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, GitMerge, MessageCircle, User,
  LogOut, Sun, Moon, Bell, X, Video, Users,
  TrendingUp, Lightbulb, UserCheck, UserX, Mail, Send, MoreHorizontal,
  MessageSquare,
} from 'lucide-react';

const baseNavLinks = [
  { href: '/dashboard', label: 'Discover',   icon: LayoutDashboard },
  { href: '/matches',   label: 'Matches',    icon: GitMerge },
  { href: '/messages',  label: 'Messages',   icon: MessageCircle },
  { href: '/community', label: 'Community',  icon: Users },
  { href: '/profile',   label: 'Profile',    icon: User },
];

const newbieNavLinks = [
  { href: '/dashboard',          label: 'Discover',         icon: LayoutDashboard },
  { href: '/become-investor',    label: 'Become Investor',  icon: TrendingUp },
  { href: '/become-founder',     label: 'Become Founder',   icon: Lightbulb },
  { href: '/messages',           label: 'Messages',         icon: MessageCircle },
  { href: '/community',          label: 'Community',        icon: Users },
  { href: '/profile',            label: 'Profile',          icon: User },
];

// (NotificationPanel removed — notifications now live at /notifications)

/* ── StarTalk wordmark logo (provided SVG) ───────────────────────── */
function StarTalkLogo({ size = 'md' }) {
  const height = size === 'sm' ? 22 : 30;
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1024 256"
      height={height}
      width="auto"
      style={{ display: 'block', color: 'var(--text-primary)' }}
      aria-label="startalk"
    >
      <path fill="currentColor" d="M698.162659,154.033295 C698.155090,162.527863 698.149963,170.527786 698.136780,178.527695 C698.130554,182.305664 698.299255,186.264053 692.865662,186.312088 C687.651001,186.358200 687.797424,182.603134 687.786377,178.971237 C687.782959,177.847382 687.621216,176.724014 687.538025,175.676498 C686.022644,175.237213 685.515625,176.331772 684.825928,176.938065 C673.055603,187.284637 659.699219,189.767349 645.334534,183.809830 C630.240906,177.550003 621.906006,165.924088 621.689148,149.365875 C621.478821,133.310593 629.007263,121.542274 643.380371,114.578979 C669.055969,102.140030 697.956360,120.431160 698.160828,149.038559 C698.171570,150.538513 698.161987,152.038620 698.162659,154.033295 M682.987366,165.414307 C683.737000,164.117889 684.568420,162.861343 685.223511,161.518814 C691.212402,149.246567 687.445984,133.997009 676.404907,125.694023 C665.965698,117.843628 651.541809,118.355850 641.837158,126.921562 C629.241455,138.039017 628.639221,158.108551 640.553711,169.691635 C652.230408,181.043457 671.270752,179.368362 682.987366,165.414307z"/>
      <path fill="currentColor" d="M829.435486,166.580307 C833.434814,171.290833 837.197937,175.737717 840.943665,180.199219 C841.998535,181.455643 843.498047,182.693390 842.685913,184.545258 C841.782654,186.605011 839.705322,186.234497 837.895752,186.409241 C834.776428,186.710495 832.574951,185.471176 830.590088,183.071304 C822.739807,173.579788 814.635498,164.296814 806.865540,154.741241 C804.278076,151.559189 802.719177,151.631042 799.312317,154.040619 C793.294250,158.296951 791.008545,163.462128 791.851807,170.588531 C792.259827,174.036179 791.989868,177.573090 791.909363,181.066879 C791.833313,184.370651 790.367676,186.354248 786.737976,186.392014 C783.061218,186.430267 781.667419,184.506836 781.667786,181.120682 C781.671143,149.321838 781.672913,117.523003 781.675720,85.724167 C781.676025,82.783035 783.000854,80.997871 786.052856,80.732956 C789.205994,80.459244 791.243591,81.751366 791.677185,84.986374 C791.919250,86.792755 791.987427,88.634018 791.987061,90.459534 C791.984375,105.609550 791.921143,120.759613 791.941406,135.909561 C791.945801,139.193100 791.545532,142.538483 792.718872,145.748672 C794.676819,146.318024 795.521545,144.774002 796.539673,143.853195 C807.278564,134.141190 818.020569,124.431374 828.638611,114.588104 C831.209717,112.204704 833.770020,110.431038 837.449097,110.859566 C839.106934,111.052673 840.963684,110.866333 841.823792,112.626694 C842.754150,114.530693 841.250183,115.752312 840.075928,116.888481 C833.855286,122.907372 827.607422,128.898224 821.343750,134.872330 C808.747192,146.886459 809.743591,142.227722 819.946228,155.177948 C822.932373,158.968323 826.105347,162.611526 829.435486,166.580307z"/>
      <path fill="currentColor" d="M412.765350,186.357391 C391.913757,185.224152 376.213043,168.043274 376.736603,147.403839 C377.231262,127.906471 394.348511,111.028000 413.917969,110.741257 C437.995300,110.388451 454.195038,126.309219 454.283447,150.440903 C454.319458,160.266922 454.333679,170.093277 454.296600,179.919235 C454.273254,186.112656 449.796387,189.067993 444.908569,185.280273 C439.341797,180.966400 434.727997,180.687439 428.827087,184.204636 C424.147308,186.994003 418.569550,186.714539 412.765350,186.357391 M396.562103,127.039810 C395.740540,127.865944 394.892548,128.667603 394.101471,129.521957 C384.279083,140.129486 383.663940,154.853714 392.546906,166.500671 C400.869659,177.413086 417.175659,181.306946 428.849976,174.218384 C434.153625,170.998032 438.371857,169.522644 443.334595,173.896408 C443.473419,174.018738 443.934387,173.775574 444.241913,173.689178 C445.022400,169.587997 445.106171,146.563431 444.186401,142.895218 C443.382538,139.689072 442.734711,136.438248 440.823944,133.570755 C430.886719,118.657639 411.228333,115.470497 396.562103,127.039810z"/>
      <path fill="currentColor" d="M265.225464,122.625198 C257.999603,119.498222 250.973358,119.215042 243.982880,121.823624 C240.068176,123.284431 237.051422,125.755264 237.014404,130.567001 C236.977921,135.311295 239.729599,137.815536 243.681534,139.523529 C251.206299,142.775681 259.351013,144.029388 267.027283,146.781372 C273.842987,149.224838 279.761047,152.807358 282.016235,160.259308 C284.560394,168.666336 280.935028,177.242722 273.010376,182.084396 C260.344025,189.823074 238.579498,188.020035 227.357407,178.266693 C226.232162,177.288742 225.134689,176.216263 224.274307,175.009430 C222.595154,172.654160 222.688721,170.240402 224.954132,168.323563 C227.171432,166.447433 229.657166,166.414719 231.655045,168.615921 C240.313782,178.155792 251.246323,178.174133 262.571045,175.884720 C268.401215,174.706085 271.555664,170.921677 271.819824,166.193634 C272.144531,160.381363 268.408661,157.869232 263.699829,156.286469 C257.547455,154.218521 251.335495,152.328049 245.150635,150.356598 C243.723297,149.901642 242.279129,149.487534 240.881424,148.953308 C231.527313,145.378174 225.925720,138.500626 226.067261,130.813507 C226.221390,122.443909 232.582443,114.578842 242.295883,112.144600 C254.773224,109.017708 266.837646,109.742371 276.977417,118.976402 C279.525848,121.297165 282.778931,124.178871 279.368896,127.789551 C276.184631,131.161179 273.122162,128.989517 270.390625,126.283012 C268.998077,124.903206 267.188171,123.944641 265.225464,122.625198z"/>
      <path fill="currentColor" d="M350.475586,185.761444 C335.124176,190.214920 318.255341,179.163818 318.984467,159.349945 C319.376221,148.703369 318.914032,138.027618 319.152710,127.372093 C319.256226,122.751610 317.939301,120.388756 312.945770,121.031776 C311.145233,121.263634 309.215668,121.211189 307.644531,120.063942 C306.000092,118.863190 305.518890,117.112579 305.964600,115.171059 C306.414978,113.209244 307.654236,112.092781 309.688385,111.630630 C312.660675,110.955338 316.565948,112.448875 318.434631,109.349693 C320.063812,106.647675 318.914062,103.146034 319.126007,100.005501 C319.260590,98.012032 319.184296,95.984528 319.528442,94.029655 C320.047729,91.079887 322.186920,89.910065 324.991913,90.053223 C327.671967,90.190002 329.339233,91.560989 329.392059,94.445602 C329.458893,98.099533 330.256409,101.723427 329.697388,105.407623 C329.077332,109.494049 330.873077,111.250015 335.035034,111.040131 C338.352936,110.872810 341.698273,111.020920 345.019806,111.221809 C348.041351,111.404541 350.114044,112.860565 350.093781,116.192787 C350.073273,119.557709 347.961060,120.902206 344.916656,120.995621 C341.255310,121.107956 337.589020,121.086311 333.925049,121.074684 C331.241425,121.066177 329.940155,122.351967 329.951630,125.031578 C330.007141,138.021774 329.714081,151.025223 330.220184,163.997604 C330.556427,172.616180 336.991180,177.085922 346.263580,176.133347 C348.894135,175.863098 351.419586,175.787155 352.693329,178.592422 C353.925842,181.306961 353.552734,183.801208 350.475586,185.761444z"/>
      <path fill="currentColor" d="M576.723511,121.509338 C574.768921,123.145721 575.151855,125.080521 575.145935,126.862625 C575.108582,138.192688 575.078552,149.523285 575.149231,160.853043 C575.217102,171.735779 581.089355,177.193237 591.873413,176.195496 C595.645508,175.846497 598.300659,176.695145 598.715637,180.716064 C599.143860,184.865387 596.400513,186.004776 592.795288,186.415619 C576.992615,188.216522 564.983765,177.943573 564.701355,161.981293 C564.500916,150.654861 564.730286,139.321442 564.617371,127.992645 C564.554138,121.654015 564.017395,121.194252 557.799072,120.986702 C554.371216,120.872284 551.218689,120.415207 551.251465,116.020264 C551.281860,111.950569 554.368347,111.416916 557.511414,111.123695 C564.591309,110.463226 564.600342,110.461563 564.689087,103.522751 C564.725342,100.690735 564.641724,97.855659 564.739685,95.026367 C564.854248,91.718033 566.981018,90.317947 569.978943,90.167839 C573.247375,90.004181 574.910950,91.830757 575.054321,95.009544 C575.151794,97.170975 575.079285,99.340302 575.074890,101.506081 C575.055237,111.117485 575.054199,111.114868 584.437927,111.125168 C586.103821,111.126991 587.771667,111.115303 589.435120,111.189575 C592.557129,111.328987 595.091370,112.276672 595.164795,116.006378 C595.239136,119.783714 592.719360,120.771866 589.583740,120.908882 C585.430664,121.090370 581.274048,121.191643 576.723511,121.509338z"/>
      <path fill="currentColor" d="M732.744995,119.999886 C732.756775,109.342072 732.764954,99.184258 732.785583,89.026466 C732.788269,87.695404 732.710754,86.341415 732.919739,85.038055 C733.428162,81.868446 735.490601,80.558006 738.588013,80.672989 C741.613525,80.785301 743.178040,82.405548 743.248413,85.385208 C743.338989,89.213539 743.358582,93.044220 743.359070,96.873894 C743.362671,124.349808 743.329895,151.825775 743.375854,179.301590 C743.382385,183.175293 742.985291,186.424210 737.963196,186.337204 C733.230835,186.255173 732.821167,183.036102 732.817688,179.448593 C732.798828,159.799026 732.770386,140.149460 732.744995,119.999886z"/>
      <path fill="currentColor" d="M526.562744,120.308197 C522.964844,120.429276 519.736145,120.117935 516.673218,120.691620 C504.535492,122.964996 497.284454,131.765594 497.172333,144.215546 C497.064514,156.189896 497.148651,168.165939 497.131195,180.141205 C497.126129,183.603104 496.443909,186.532913 492.016571,186.498825 C488.864960,186.474564 486.796783,185.210678 486.863831,181.832336 C487.153992,167.214417 485.812408,152.551575 487.572937,137.982269 C489.330719,123.435783 501.805206,111.923859 516.491821,110.884575 C519.471130,110.673729 522.476196,110.798294 525.469116,110.814316 C528.259949,110.829247 530.487244,111.897766 530.888550,114.871765 C531.268005,117.684631 530.019226,119.710670 526.562744,120.308197z"/>
      <path fill="currentColor" d="M406.453674,147.561325 C406.692230,150.558105 405.352875,151.995087 402.796356,152.200836 C400.907227,152.352844 399.576050,151.344269 399.058594,149.546249 C398.474670,147.517456 399.255737,145.821106 401.106567,144.960022 C403.535278,143.830048 405.252625,144.951965 406.453674,147.561325z"/>
      <path fill="currentColor" d="M418.695984,146.018585 C420.332062,148.556213 419.851868,150.420013 417.589081,151.644577 C415.818237,152.602890 414.062195,152.265411 412.736176,150.695282 C411.685913,149.451721 411.513458,147.952438 412.476624,146.620529 C414.102692,144.371933 416.167206,144.185822 418.695984,146.018585z"/>
      <path fill="currentColor" d="M431.538696,150.936005 C429.419983,152.655365 427.610382,152.536011 425.968903,150.911942 C424.794800,149.750259 424.563995,148.303421 425.341736,146.832184 C426.098114,145.401413 427.402344,144.525238 428.990967,144.793579 C432.549835,145.394760 432.994720,147.675156 431.538696,150.936005z"/>
    </svg>
  );
}

// ── Contact Us Modal ─────────────────────────────────────────────
function ContactModal({ user, onClose }) {
  const [form, setForm] = useState({
    username: user?.email?.split('@')[0] || '',
    gmail: '',
    complaint: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.gmail.trim() || !form.complaint.trim()) {
      toast.error('Gmail and complaint are required');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/contact', form);
      toast.success('Message sent! We will get back to you soon.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl p-6 shadow-modal" style={{ backgroundColor: 'var(--card)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'var(--primary-100)' }}>
              <Mail className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            </div>
            <h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'var(--text-primary)' }}>
              Contact Us
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Your Username
            </label>
            <input
              className="input w-full"
              placeholder="Your name or username"
              value={form.username}
              onChange={set('username')}
              maxLength={100}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Gmail Address *
            </label>
            <input
              type="email"
              className="input w-full"
              placeholder="yourname@gmail.com"
              value={form.gmail}
              onChange={set('gmail')}
              required
            />
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              We will reply to this address.
            </p>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}>
              Your Complaint / Message *
            </label>
            <textarea
              className="input w-full resize-none"
              style={{ height: '120px' }}
              placeholder="Describe your issue, feedback, or complaint in detail…"
              value={form.complaint}
              onChange={set('complaint')}
              maxLength={2000}
              required
            />
            <p className="text-xs text-right mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {form.complaint.length}/2000
            </p>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 rounded-lg">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              {submitting
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Send className="w-4 h-4" />}
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { unreadCount } = useNotifications();
  const { socket } = useSocket();
  const pathname = usePathname();
  const router = useRouter();
  const [showContact, setShowContact] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const navLinks = user?.role === 'newbie' ? newbieNavLinks : baseNavLinks;

  // Live toasts for all incoming notifications
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => {
      if (notif.type === 'connect_request_investor') {
        toast(
          (t) => (
            <div className="flex flex-col gap-2 min-w-[240px]">
              <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                {notif.title}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{notif.body}</p>
              <div className="flex gap-2 mt-1">
                <button
                  className="flex-1 py-1.5 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--primary)' }}
                  onClick={async () => {
                    toast.dismiss(t.id);
                    try {
                      const { data } = await api.post(`/connect-requests/${notif.data.connect_request_id}/accept`);
                      toast.success('Request accepted!');
                      router.push(`/messages/direct/${data.conversation_id}`);
                    } catch (err) {
                      toast.error(err.response?.data?.error || 'Failed to accept');
                    }
                  }}
                >
                  Accept
                </button>
                <button
                  className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                  onClick={async () => {
                    toast.dismiss(t.id);
                    try {
                      await api.post(`/connect-requests/${notif.data.connect_request_id}/decline`);
                    } catch {}
                  }}
                >
                  Decline
                </button>
              </div>
            </div>
          ),
          { duration: 15000, position: 'top-right' }
        );
      } else if (notif.type === 'connection_request') {
        toast(
          (t) => (
            <div className="flex flex-col gap-2 min-w-[240px]">
              <p className="text-sm font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                {notif.title}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{notif.body}</p>
              <div className="flex gap-2 mt-1">
                <button
                  className="flex-1 py-1.5 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--primary)' }}
                  onClick={async () => {
                    toast.dismiss(t.id);
                    try {
                      const { data } = await api.post(`/newbies/connect/${notif.data.request_id}/accept`);
                      toast.success('Connection accepted!');
                      router.push(`/messages/direct/${data.conversation_id}`);
                    } catch (err) {
                      toast.error(err.response?.data?.error || 'Failed to accept');
                    }
                  }}
                >
                  Accept
                </button>
                <button
                  className="flex-1 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                  onClick={() => toast.dismiss(t.id)}
                >
                  Later
                </button>
              </div>
            </div>
          ),
          { duration: 10000, position: 'top-right' }
        );
      } else {
        // Skip message toasts if the user is already in that chat
        if (notif.type === 'direct_message' && pathname === `/messages/direct/${notif.data?.conversation_id}`) return;
        if (notif.type === 'group_message' && pathname === `/community/group/${notif.data?.group_id}`) return;

        const Icon = (notif.type === 'direct_message' || notif.type === 'group_message')
          ? MessageSquare
          : Bell;
        const dest = notif.type === 'direct_message'
          ? `/messages/direct/${notif.data?.conversation_id}`
          : notif.type === 'group_message'
            ? `/community/group/${notif.data?.group_id}`
            : notif.data?.session_id
              ? `/session/${notif.data.session_id}`
              : notif.data?.community
                ? `/community/${notif.data.community}`
                : '/notifications';

        toast(
          (t) => (
            <div
              className="flex items-start gap-3 min-w-[240px] cursor-pointer"
              onClick={() => { toast.dismiss(t.id); router.push(dest); }}
            >
              <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-snug" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  {notif.title}
                </p>
                {notif.body && (
                  <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {notif.body}
                  </p>
                )}
              </div>
            </div>
          ),
          { duration: 5000, position: 'top-right' }
        );
      }
    };
    socket.on('notification', handler);
    return () => socket.off('notification', handler);
  }, [socket, router]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <>
      {showContact && <ContactModal user={user} onClose={() => setShowContact(false)} />}

      {/* ── Desktop: fixed top navbar ── */}
      <nav
        className="hidden md:flex fixed top-0 left-0 right-0 h-16 z-50 items-center justify-between px-6 border-b"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', backdropFilter: 'blur(12px)' }}
      >
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center flex-shrink-0">
          <StarTalkLogo size="md" />
        </Link>

        {/* Center nav links */}
        <div className="flex items-center gap-1">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all"
                style={{
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  backgroundColor: active ? 'var(--primary-50)' : 'transparent',
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}

          {/* Notifications */}
          <Link
            href="/notifications"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all"
            style={{
              color: pathname.startsWith('/notifications') ? 'var(--primary)' : 'var(--text-secondary)',
              backgroundColor: pathname.startsWith('/notifications') ? 'var(--primary-50)' : 'transparent',
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            <div className="relative">
              <Bell className="w-4 h-4 flex-shrink-0" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full text-white text-[8px] font-bold flex items-center justify-center"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            <span>Alerts</span>
          </Link>
        </div>

        {/* Right: user info + actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* User chip */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
            <span className="text-xs font-semibold capitalize" style={{ color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
              {user?.role}
            </span>
            <span className="text-[11px] truncate max-w-[140px]" style={{ color: 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>
              {user?.email}
            </span>
          </div>

          <button onClick={toggle} className="btn-ghost p-2 rounded-full" title="Toggle theme">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button onClick={() => setShowContact(true)} className="btn-ghost p-2 rounded-full" title="Contact Us">
            <Mail className="w-4 h-4" />
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{ color: '#ef4444', fontFamily: "'DM Sans', sans-serif" }}
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden lg:inline">Log out</span>
          </button>
        </div>
      </nav>

      {/* ── Mobile: slim top branding bar ── */}
      <div
        className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 border-b"
        style={{
          height: '48px',
          backgroundColor: 'var(--card)',
          borderColor: 'var(--border)',
        }}
      >
        <Link href="/dashboard">
          <StarTalkLogo size="sm" />
        </Link>
        <Link
          href="/notifications"
          className="relative p-2 rounded-full"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span
              className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full text-white text-[8px] font-bold flex items-center justify-center"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
      </div>

      {/* ── Mobile: floating pill bottom nav (matches the crypto wallet photo) ── */}
      <nav
        className="md:hidden fixed bottom-3 left-3 right-3 z-50 flex items-center justify-around px-1 rounded-2xl"
        style={{
          backgroundColor: 'var(--nav-bg)',
          border: '1px solid var(--border)',
          height: '62px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
        }}
      >
        {navLinks.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 flex-1 py-2"
            >
              <div
                className="flex items-center justify-center w-8 h-7 rounded-lg mb-0.5"
                style={{ backgroundColor: active ? 'var(--primary-50)' : 'transparent' }}
              >
                <Icon className="w-[18px] h-[18px]" style={{ color: active ? 'var(--primary)' : 'var(--text-muted)' }} />
              </div>
              <span
                className="text-[9px] font-semibold"
                style={{ color: active ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}
              >
                {label}
              </span>
            </Link>
          );
        })}

        {/* Mobile bell */}
        <Link href="/notifications" className="flex flex-col items-center gap-0.5 flex-1 py-2">
          <div
            className="flex items-center justify-center w-8 h-7 rounded-lg mb-0.5 relative"
            style={{ backgroundColor: pathname.startsWith('/notifications') ? 'var(--primary-50)' : 'transparent' }}
          >
            <Bell className="w-[18px] h-[18px]" style={{ color: pathname.startsWith('/notifications') || unreadCount > 0 ? 'var(--primary)' : 'var(--text-muted)' }} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full text-white text-[8px] font-bold flex items-center justify-center"
                style={{ backgroundColor: 'var(--primary)' }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <span className="text-[9px] font-semibold" style={{ color: pathname.startsWith('/notifications') ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>Alerts</span>
        </Link>

        {/* More menu */}
        <div className="relative flex-1 flex flex-col items-center">
          {showMoreMenu && (
            <div
              className="absolute bottom-full right-0 mb-2 rounded-2xl overflow-hidden"
              style={{ backgroundColor: 'var(--nav-bg)', border: '1px solid var(--border)', minWidth: '168px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
            >
              <button onClick={() => { toggle(); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif" }}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              <button onClick={() => { setShowContact(true); setShowMoreMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm border-t"
                style={{ color: 'var(--text-primary)', fontFamily: "'DM Sans', sans-serif", borderColor: 'var(--border)' }}
              >
                <Mail className="w-4 h-4 flex-shrink-0" /> Contact Us
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm border-t"
                style={{ color: '#ef4444', fontFamily: "'DM Sans', sans-serif", borderColor: 'var(--border)' }}
              >
                <LogOut className="w-4 h-4 flex-shrink-0" /> Log out
              </button>
            </div>
          )}
          <button
            onClick={() => setShowMoreMenu((v) => !v)}
            className="flex flex-col items-center gap-0.5 w-full py-2"
          >
            <div
              className="flex items-center justify-center w-8 h-7 rounded-lg mb-0.5"
              style={{ backgroundColor: showMoreMenu ? 'var(--primary-50)' : 'transparent' }}
            >
              <MoreHorizontal className="w-[18px] h-[18px]" style={{ color: showMoreMenu ? 'var(--primary)' : 'var(--text-muted)' }} />
            </div>
            <span className="text-[9px] font-semibold" style={{ color: showMoreMenu ? 'var(--primary)' : 'var(--text-muted)', fontFamily: "'DM Sans', sans-serif" }}>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
