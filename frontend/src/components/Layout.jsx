import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, Layers, PackagePlus, PackageMinus,
  ArrowLeftRight, Boxes, AlertTriangle,
} from 'lucide-react';
import logo from '../logo/website logo.jpg';

const NAV = [
  { to: '/',                  label: 'Dashboard',      Icon: LayoutDashboard },
  { to: '/products',          label: 'Products',       Icon: Package         },
  { to: '/variants',          label: 'Variants',       Icon: Layers          },
  { to: '/stock/receive',     label: 'Stock In',       Icon: PackagePlus     },
  { to: '/stock/issue',       label: 'Stock Out',      Icon: PackageMinus    },
  { to: '/stock/movements',   label: 'Movements',      Icon: ArrowLeftRight  },
  { to: '/stock/available',   label: 'Available Stock',Icon: Boxes           },
  { to: '/stock/low-stock',   label: 'Low Stock Alerts',Icon: AlertTriangle  },
];

function formatDate(d) {
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: 220,
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 200,
        boxShadow: '2px 0 8px rgba(0,0,0,0.18)',
      }}>
        {/* Brand */}
        <div style={{
          padding: '24px 20px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#c9a84c', letterSpacing: 2 }}>
            HEERAJI
          </div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2, letterSpacing: 1, textTransform: 'uppercase' }}>
            Fashion LLP
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 20px',
                fontSize: 13,
                fontWeight: 500,
                color: isActive ? '#c9a84c' : 'rgba(255,255,255,0.6)',
                borderLeft: isActive ? '3px solid #c9a84c' : '3px solid transparent',
                background: isActive ? 'rgba(201,168,76,0.08)' : 'transparent',
                transition: 'all 0.15s ease',
                textDecoration: 'none',
              })}
            >
              <Icon size={15} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          fontSize: 10,
          color: 'rgba(255,255,255,0.25)',
          textAlign: 'center',
          letterSpacing: 0.5,
        }}>
          HEERAJI Fashion LLP © 2025
        </div>
      </aside>

      {/* ── Right side ── */}
      <div style={{ marginLeft: 220, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <header style={{
          position: 'fixed',
          top: 0, left: 220, right: 0,
          height: 60,
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          zIndex: 100,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        }}>
          {/* Logo + name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <img
              src={logo}
              alt="HEERAJI Logo"
              style={{ height: 36, width: 36, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }}
            />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#1e293b', lineHeight: 1.1 }}>
                HEERAJI Fashion LLP
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                Inventory Management
              </div>
            </div>
          </div>

          {/* Right side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 12, color: '#64748b' }}>{formatDate(new Date())}</span>
            <span className="badge badge-gold" style={{ fontSize: 11, fontWeight: 600 }}>
              Inventory System
            </span>
          </div>
        </header>

        {/* Page content */}
        <main style={{ marginTop: 60, minHeight: 'calc(100vh - 60px)', background: '#f1f5f9' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
