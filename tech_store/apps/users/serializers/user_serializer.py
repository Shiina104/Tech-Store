from django.contrib.auth import authenticate
from rest_framework import serializers

from apps.users.models import Branch, StaffProfile, User


class StaffProfileSerializer(serializers.ModelSerializer):
    branch = serializers.PrimaryKeyRelatedField(queryset=Branch.objects.filter(active=True), allow_null=True, required=False)

    class Meta:
        model = StaffProfile
        fields = (
            "id",
            "user",
            "employee_code",
            "full_name",
            "gender",
            "birthday",
            "address",
            "department",
            "branch",
            "branch_joined_date",
            "hire_date",
            "working_methods",
            "employment_status",
            "base_salary",
            "allowance",
            "bonus",
            "work_shift",
            "working_start_time",
            "working_end_time",
            "active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "user", "active", "created_at", "updated_at")


class StaffProfileManageSerializer(serializers.ModelSerializer):
    STAFF_ROLE_CHOICES = (
        ("saler", "saler"),
        ("receptionist", "receptionist"),
        ("technician", "technician"),
        ("branch_manager", "branch_manager"),
    )

    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user_username = serializers.CharField(source="user.username", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_phone = serializers.CharField(source="user.phone", read_only=True)
    user_role = serializers.CharField(source="user.role", read_only=True)

    username = serializers.CharField(write_only=True, required=False)
    password = serializers.CharField(write_only=True, required=False)
    first_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    last_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=STAFF_ROLE_CHOICES, write_only=True, required=False)

    class Meta:
        model = StaffProfile
        fields = (
            "id",
            "user_id",
            "user_username",
            "user_email",
            "user_phone",
            "user_role",
            "username",
            "password",
            "first_name",
            "last_name",
            "email",
            "phone",
            "role",
            "employee_code",
            "full_name",
            "gender",
            "birthday",
            "address",
            "department",
            "branch",
            "branch_joined_date",
            "hire_date",
            "working_methods",
            "employment_status",
            "base_salary",
            "allowance",
            "bonus",
            "work_shift",
            "working_start_time",
            "working_end_time",
            "active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "user_id", "user_username", "user_email", "user_phone", "user_role", "active", "created_at", "updated_at")

    def validate(self, attrs):
        if self.instance is None:
            required_fields = ["username", "password", "role"]
            for field in required_fields:
                if not attrs.get(field):
                    raise serializers.ValidationError({field: "This field is required when creating staff account."})

        request = self.context.get("request")
        selected_role = attrs.get("role")
        if request and request.user.role == "branch_manager" and selected_role == "branch_manager":
            raise serializers.ValidationError({"role": "Branch manager cannot create another branch manager."})

        return attrs

    def create(self, validated_data):
        user_data = {
            "username": validated_data.pop("username"),
            "password": validated_data.pop("password"),
            "first_name": validated_data.pop("first_name", ""),
            "last_name": validated_data.pop("last_name", ""),
            "email": validated_data.pop("email", ""),
            "phone": validated_data.pop("phone", ""),
            "role": validated_data.pop("role"),
        }
        user = User.objects.create_user(
            username=user_data["username"],
            password=user_data["password"],
            first_name=user_data["first_name"],
            last_name=user_data["last_name"],
            email=user_data["email"],
            phone=user_data["phone"],
            role=user_data["role"],
        )
        return StaffProfile.objects.create(user=user, **validated_data)

    def update(self, instance, validated_data):
        user = instance.user

        if "username" in validated_data:
            user.username = validated_data.pop("username")
        if "first_name" in validated_data:
            user.first_name = validated_data.pop("first_name")
        if "last_name" in validated_data:
            user.last_name = validated_data.pop("last_name")
        if "email" in validated_data:
            user.email = validated_data.pop("email")
        if "phone" in validated_data:
            user.phone = validated_data.pop("phone")
        if "role" in validated_data:
            user.role = validated_data.pop("role")
        if "password" in validated_data:
            user.set_password(validated_data.pop("password"))
        user.save()

        return super().update(instance, validated_data)


class UserSerializer(serializers.ModelSerializer):
    staff_profile = StaffProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ("id", "username", "first_name", "last_name", "role", "email", "phone", "address", "is_active", "avatar", "staff_profile")
        read_only_fields = ["id"]

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        try:
            ret["avatar"] = instance.avatar.url if instance.avatar else None
        except Exception:
            pass
        return ret

    def get_branch(self, obj):
        return obj.branch.id if obj.branch else None


class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = (
            "username",
            "password",
            "confirm_password",
            "first_name",
            "last_name",
            "email",
            "phone",
        )

    def validate(self, data):
        if data["password"] != data["confirm_password"]:
            raise serializers.ValidationError("Passwords don't match")
        requested_role = self.initial_data.get("role")
        if requested_role and requested_role != "customer":
            raise serializers.ValidationError({"role": "Public register only supports customer account."})
        return data

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        password = validated_data.pop("password")
        validated_data["role"] = "customer"
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()

        return user


class UserLoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField()

    def validate(self, data):
        username = data.get("username")
        password = data.get("password")

        if username and password:
            user = authenticate(username=username, password=password)
            if user:
                if not user.is_active:
                    raise serializers.ValidationError("User is inactive")
                data["user"] = user
            else:
                raise serializers.ValidationError("Username or password is incorrect")
        else:
            raise serializers.ValidationError("Please provide both username and password")
        return data


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.check_password(attrs["old_password"]):
            raise serializers.ValidationError({"old_password": "Old password is incorrect."})
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        if attrs["old_password"] == attrs["new_password"]:
            raise serializers.ValidationError({"new_password": "New password must be different from old password."})
        return attrs


class BranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Branch
        fields = ["id", "name", "address", "phone", "email", "opening_hours", "active", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
