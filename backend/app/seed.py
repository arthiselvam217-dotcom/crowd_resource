import bcrypt
from .database import db_session, init_schema
from .services.ranking_service import recalculate_rankings


def seed_database():
    with db_session() as conn:
        init_schema(conn)

        conn.executescript(
            """
            DELETE FROM allocations;
            DELETE FROM votes;
            DELETE FROM requests;
            DELETE FROM resources;
            DELETE FROM users;
            """
        )

        pw_admin = bcrypt.hashpw(b"admin123", bcrypt.gensalt(rounds=10)).decode("utf-8")
        pw_user = bcrypt.hashpw(b"user123", bcrypt.gensalt(rounds=10)).decode("utf-8")

        u_admin = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Admin Officer", "admin@allocator.com", pw_admin, "admin"),
        ).lastrowid
        u_alice = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Alice Green", "alice@example.com", pw_user, "user"),
        ).lastrowid
        u_bob = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Bob Vance", "bob@example.com", pw_user, "user"),
        ).lastrowid
        u_charlie = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Dr. Charlie Kelly", "charlie@example.com", pw_user, "user"),
        ).lastrowid
        u_diana = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Diana Prince", "diana@example.com", pw_user, "user"),
        ).lastrowid

        r_laptop = conn.execute(
            """
            INSERT INTO resources (name, category, description, total_quantity, available_quantity, allocated_quantity, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Laptop",
                "IT Equipment",
                "Standard high-spec laptop for field coordination and data processing",
                20,
                12,
                8,
                "available",
            ),
        ).lastrowid
        r_med = conn.execute(
            """
            INSERT INTO resources (name, category, description, total_quantity, available_quantity, allocated_quantity, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Emergency Medical Kit",
                "Healthcare",
                "Comprehensive trauma and first-aid supplies for mobile response teams",
                15,
                9,
                6,
                "available",
            ),
        ).lastrowid
        r_gen = conn.execute(
            """
            INSERT INTO resources (name, category, description, total_quantity, available_quantity, allocated_quantity, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Portable Generator (5kVA)",
                "Power & Energy",
                "Fuel-efficient generator for emergency lighting and essential clinic power",
                8,
                3,
                5,
                "available",
            ),
        ).lastrowid
        r_water = conn.execute(
            """
            INSERT INTO resources (name, category, description, total_quantity, available_quantity, allocated_quantity, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Water Filtration Unit",
                "Sanitation",
                "Rapid purification filter capable of 500 liters/day for community hubs",
                25,
                18,
                7,
                "available",
            ),
        ).lastrowid

        req1 = conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                u_alice,
                r_laptop,
                2,
                "critical",
                "Emergency intake center setup after severe flooding in Sector 4",
                "We need 2 laptops immediately to register displaced families and coordinate food dispatch.",
                4,
            ),
        ).lastrowid

        req2 = conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                u_charlie,
                r_med,
                2,
                "high",
                "Mobile outreach clinic serving 120 vulnerable patients this weekend",
                "Current supply depleted during triage yesterday; need sterile surgical kits.",
                3,
            ),
        ).lastrowid

        req3 = conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                u_bob,
                r_laptop,
                3,
                "medium",
                "Volunteer training workshop on disaster mapping tools",
                "Training 15 new volunteers next Tuesday for geospatial survey work.",
                2,
            ),
        ).lastrowid

        req4 = conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                u_diana,
                r_gen,
                1,
                "critical",
                "Refrigerated medicine storage power failure in North Clinic",
                "Insulin and vaccines are at risk of spoiling within 6 hours due to grid cut.",
                4,
            ),
        ).lastrowid

        conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                u_bob,
                r_water,
                1,
                "low",
                "Routine maintenance station filter upgrade",
                "Proactive replacement for outpost station B before rainy season.",
                0,
            ),
        )

        votes = [
            (u_bob, req1), (u_charlie, req1), (u_diana, req1), (u_admin, req1),
            (u_alice, req2), (u_bob, req2), (u_diana, req2),
            (u_alice, req3), (u_charlie, req3),
            (u_alice, req4), (u_bob, req4), (u_charlie, req4), (u_admin, req4),
        ]
        conn.executemany("INSERT INTO votes (user_id, request_id) VALUES (?, ?)", votes)

        past_req = conn.execute(
            """
            INSERT INTO requests (user_id, resource_id, requested_quantity, urgency, reason, description, votes_count, priority_score, status, allocated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'allocated', datetime('now', '-2 days'))
            """,
            (
                u_alice,
                r_laptop,
                4,
                "critical",
                "Rapid Response command trailer setup",
                "Dispatched initial 4 laptops for regional coordination center.",
                6,
                94.5,
            ),
        ).lastrowid

        conn.execute(
            """
            INSERT INTO allocations (request_id, resource_id, user_id, allocated_quantity, allocated_by_user_id, notes, allocated_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now', '-2 days'))
            """,
            (
                past_req,
                r_laptop,
                u_alice,
                4,
                u_admin,
                "Approved and issued from Central Depot by Admin Officer",
            ),
        )

        ranked = recalculate_rankings(conn)
        return len(ranked)


if __name__ == "__main__":
    count = seed_database()
    print(f"Database seeded successfully with {count} ranked pending requests.")
