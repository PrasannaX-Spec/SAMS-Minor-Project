from django.apps import apps as django_apps


def schedule_has_attendance(schedule) -> bool:
    """
    Safely detect whether an Attendance record exists for the given DutySchedule.
    Works seamlessly once RJ's `attendance` app is integrated.
    """
    try:
        attendance_model = django_apps.get_model('attendance', 'Attendance')
    except LookupError:
        return False
    return attendance_model.objects.filter(schedule_id=schedule.pk).exists()
