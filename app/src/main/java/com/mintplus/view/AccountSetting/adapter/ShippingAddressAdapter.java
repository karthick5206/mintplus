package com.mintplus.view.AccountSetting.adapter;

import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.R;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.Utils;

import org.apache.commons.text.WordUtils;

import java.util.ArrayList;
import java.util.List;

public class ShippingAddressAdapter extends RecyclerView.Adapter<ShippingAddressAdapter.MyViewHolder> {

    private List<AddressList> mCustomerAddressList = new ArrayList<>();
    private onTopsellingClick mOnclick;


    public ShippingAddressAdapter(List<AddressList> aCustomerAddressList, onTopsellingClick aOnclick) {
        this.mCustomerAddressList = aCustomerAddressList;
        this.mOnclick = aOnclick;
    }

    @NonNull
    @Override
    public MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new MyViewHolder(LayoutInflater.from(parent.getContext()).inflate(R.layout.address_item, parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull MyViewHolder holder, int position) {

        if (!TextUtils.isEmpty(mCustomerAddressList.get(position).houseno)) {
            String aFAddress = mCustomerAddressList.get(position).houseno + " " + mCustomerAddressList.get(position).address + "\n" + mCustomerAddressList.get(position).city + ", " +
                    mCustomerAddressList.get(position).state + " " +
                    mCustomerAddressList.get(position).pincode + " " + mCustomerAddressList.get(position).country;
            if (aFAddress.startsWith(",")) {
                aFAddress = aFAddress.replaceFirst(",", "");
            }
            aFAddress = aFAddress.replace(",,", ",");
            holder.mFullAddress.setText(aFAddress);
        } else {
            String aFullAddress = mCustomerAddressList.get(position).address + "\n" + mCustomerAddressList.get(position).city + ", " +
                    mCustomerAddressList.get(position).state + " " +
                    mCustomerAddressList.get(position).pincode + " " + mCustomerAddressList.get(position).country;
            if (aFullAddress.startsWith(",")) {
                aFullAddress = aFullAddress.replaceFirst(",", "");
            }
            aFullAddress = aFullAddress.replace(",,", ",");
            holder.mFullAddress.setText(aFullAddress);
        }

        if (mCustomerAddressList.get(position).Is_active.equalsIgnoreCase("0")) {
            holder.mEditLabel.setVisibility(View.GONE);
            holder.mDeleteLabel.setVisibility(View.GONE);
        } else{
            holder.mEditLabel.setVisibility(View.VISIBLE);
            holder.mDeleteLabel.setVisibility(View.VISIBLE);
        }



        if (!TextUtils.isEmpty(mCustomerAddressList.get(position).landmark)) {
            holder.mLandmark.setText("Landmark: " + WordUtils.capitalize(mCustomerAddressList.get(position).landmark));
            holder.mLandmark.setVisibility(View.VISIBLE);
        } else
            holder.mLandmark.setVisibility(View.GONE);

        if (!Utils.isEmpty(mCustomerAddressList.get(position).addresstype)) {
            String aAdType = mCustomerAddressList.get(position).addresstype.trim();
            holder.mAddressTypeLabel.setText(WordUtils.capitalize(aAdType));

            if (mCustomerAddressList.get(position).addresstype.equalsIgnoreCase("Home"))
                Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_homeaddress).into(holder.mAddressTypeIcon);
            else if (mCustomerAddressList.get(position).addresstype.equalsIgnoreCase("Office"))
                Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_officeaddress).into(holder.mAddressTypeIcon);
            else
                Glide.with(holder.mAddressTypeIcon).load(R.drawable.ic_locationaddress).into(holder.mAddressTypeIcon);
        }




        holder.mEditLabel.setTag(position);
        holder.mDeleteLabel.setTag(position);
    }

    class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        AppCompatImageView mAddressTypeIcon, mRightArrow;
        AppCompatTextView mAddressTypeLabel, mFullAddress, mEditLabel, mDeleteLabel, mLandmark;
        LinearLayout mTopLayout;

        MyViewHolder(View view) {
            super(view);
            mRightArrow = view.findViewById(R.id.rightheaded);
            mAddressTypeIcon = view.findViewById(R.id.addresstypeicon);
            mAddressTypeLabel = view.findViewById(R.id.addresstypename);
            mFullAddress = view.findViewById(R.id.fulladdress);
            mEditLabel = view.findViewById(R.id.editlabel);
            mDeleteLabel = view.findViewById(R.id.deletelabel);
            mTopLayout = view.findViewById(R.id.toplayout);
            mLandmark = view.findViewById(R.id.landmark);
            mEditLabel.setOnClickListener(this);
            mDeleteLabel.setOnClickListener(this);
            mTopLayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            int aId = v.getId();
            if (aId == R.id.editlabel) {
                mOnclick.onTopsellingClick(getAdapterPosition(), 1, 0);
            } else if (aId == R.id.deletelabel) {
                mOnclick.onTopsellingClick(getAdapterPosition(), 2, 0);
            }
        }
    }

    @Override
    public int getItemCount() {
        return mCustomerAddressList.size();
    }

}
