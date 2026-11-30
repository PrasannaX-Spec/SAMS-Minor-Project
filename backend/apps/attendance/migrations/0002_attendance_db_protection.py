from django.db import migrations

CREATE_TRIGGERS_SQL = """
CREATE OR REPLACE FUNCTION protect_attendance_record()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'ABSENT' THEN
        RAISE EXCEPTION 'ABSENT attendance records are immutable and cannot be updated';
    END IF;
    IF OLD.guard_id IS DISTINCT FROM NEW.guard_id THEN
        RAISE EXCEPTION 'Cannot modify guard reference on attendance';
    END IF;
    IF OLD.schedule_id IS DISTINCT FROM NEW.schedule_id THEN
        RAISE EXCEPTION 'Cannot modify schedule reference on attendance';
    END IF;
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        RAISE EXCEPTION 'Cannot modify attendance status after creation';
    END IF;
    IF OLD.check_in_time IS DISTINCT FROM NEW.check_in_time THEN
        RAISE EXCEPTION 'Cannot modify check-in time after creation';
    END IF;
    IF OLD.check_in_latitude IS DISTINCT FROM NEW.check_in_latitude THEN
        RAISE EXCEPTION 'Cannot modify check-in latitude after creation';
    END IF;
    IF OLD.check_in_longitude IS DISTINCT FROM NEW.check_in_longitude THEN
        RAISE EXCEPTION 'Cannot modify check-in longitude after creation';
    END IF;
    IF OLD.created_at IS DISTINCT FROM NEW.created_at THEN
        RAISE EXCEPTION 'Cannot modify created_at timestamp';
    END IF;
    IF OLD.check_out_time IS NOT NULL AND (
        OLD.check_out_time IS DISTINCT FROM NEW.check_out_time
        OR OLD.check_out_latitude IS DISTINCT FROM NEW.check_out_latitude
        OR OLD.check_out_longitude IS DISTINCT FROM NEW.check_out_longitude
        OR OLD.working_duration IS DISTINCT FROM NEW.working_duration
    ) THEN
        RAISE EXCEPTION 'Check-out details already recorded; attendance record is immutable';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_attendance ON attendance_attendance;
CREATE TRIGGER trg_protect_attendance
BEFORE UPDATE ON attendance_attendance
FOR EACH ROW EXECUTE FUNCTION protect_attendance_record();

CREATE OR REPLACE FUNCTION prevent_attendance_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Attendance records cannot be deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_attendance_delete ON attendance_attendance;
CREATE TRIGGER trg_prevent_attendance_delete
BEFORE DELETE ON attendance_attendance
FOR EACH ROW EXECUTE FUNCTION prevent_attendance_delete();
"""

DROP_TRIGGERS_SQL = """
DROP TRIGGER IF EXISTS trg_protect_attendance ON attendance_attendance;
DROP FUNCTION IF EXISTS protect_attendance_record();
DROP TRIGGER IF EXISTS trg_prevent_attendance_delete ON attendance_attendance;
DROP FUNCTION IF EXISTS prevent_attendance_delete();
"""


def install_triggers(apps, schema_editor):
    if schema_editor.connection.vendor == 'postgresql':
        schema_editor.execute(CREATE_TRIGGERS_SQL)


def remove_triggers(apps, schema_editor):
    if schema_editor.connection.vendor == 'postgresql':
        schema_editor.execute(DROP_TRIGGERS_SQL)


class Migration(migrations.Migration):

    dependencies = [
        ('attendance', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(install_triggers, reverse_code=remove_triggers),
    ]
