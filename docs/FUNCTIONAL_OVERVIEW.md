# Functional Overview

## 1. Dashboard (Landing)
The entry point of the application provides a high-level summary of the police force readiness.
-   **Stats Grid**: Displays real-time counts of:
    -   Ready Officers vs Total Officers.
    -   Active Vehicles.
    -   Approved Shifts (Assignments).
-   **Plan Summary**: Shows the current planned day and priority assignments.
-   **Readiness Alerts**: Lists system alerts regarding force readiness (e.g., shortages, maintenance).
-   **Activity Timeline**: Tracks recent actions within the system.

## 2. Navigation & Layout
-   **Public**: Login interface.
-   **Protected (Dashboard)**: Sidebar navigation allowing access to:
    -   Roster (Daily status & assignments).
    -   Personnel (Management of officer records).
    -   Vehicles (Fleet management).
    -   Tools (Equipment tracking).
    -   Settings.

## 3. Roster Management
*Status: In Development*
Intended to be the core engine for daily deployments.
-   **Features**:
    -   Assign officers to shifts/posts.
    -   Filter by team/ward.
    -   Visualize coverage gaps.

## 4. Technical Architecture
-   **Frontend**: Next.js 15 using the App Router for nested layouts and simplified data fetching.
-   **API Integration**:
    -   `dashboardService`: Fetches summary data from `/api/dashboard/summary`.
    -   Includes error handling and fallback data structures.
-   **State Management**:
    -   `zustand` is used for client-side state (e.g., Authentication).
